//! CashDiff: automatic price-drop refunds paid in USDC.
//!
//! Liquidity providers fund a pool. The price agent co-signs each policy with the
//! price it observed at purchase time and later submits signed price attestations.
//! The agent (or the policy's user) calls `claim` with two attestations at least
//! `min_attestation_gap_secs` apart that show a lower price; the pool pays
//! `min(difference, cap)`.
//!
//! The contract with the agent, web app and extension is docs/INTERFACES.md.

use anchor_lang::prelude::*;
use anchor_lang::system_program;
use anchor_spl::token::{self, Mint, Token, TokenAccount, Transfer};

pub mod error;
pub mod state;

use error::CashDiffError;
use state::*;

declare_id!("F4hYmbfuoiiu7JHu5Tn7E3EZyeqUbnFianqK92rRosJb");

pub const POOL_SEED: &[u8] = b"pool";
pub const VAULT_SEED: &[u8] = b"vault";
pub const LP_SEED: &[u8] = b"lp";
pub const POLICY_SEED: &[u8] = b"policy";
pub const ATTESTATION_SEED: &[u8] = b"attestation";

/// How far in the future an attestation's `observed_ts` may be (clock skew).
pub const MAX_FUTURE_SKEW_SECS: i64 = 60;
/// How old an attestation's `observed_ts` may be when it is submitted. This keeps
/// the gap between two attestations close to real elapsed time.
pub const MAX_ATTESTATION_AGE_SECS: i64 = 3_600;
/// Smallest first deposit into a pool with no shares: 1 USDC, so the first shares are
/// too many to inflate with a contribution and round later depositors down to nothing.
pub const MIN_FIRST_DEPOSIT: u64 = 1_000_000;

#[program]
pub mod cashdiff {
    use super::*;

    /// One-time setup. Only the program's upgrade authority can call it.
    pub fn initialize_pool(ctx: Context<InitializePool>, params: PoolParams) -> Result<()> {
        params.validate()?;
        let pool = &mut ctx.accounts.pool;
        pool.admin = ctx.accounts.admin.key();
        pool.usdc_mint = ctx.accounts.usdc_mint.key();
        pool.vault = ctx.accounts.vault.key();
        pool.apply(&params);
        pool.rate_updated_ts = Clock::get()?.unix_timestamp;
        pool.total_shares = 0;
        pool.reserves = 0;
        pool.outstanding_exposure = 0;
        pool.total_paid = 0;
        pool.policy_count = 0;
        pool.bump = ctx.bumps.pool;
        pool.vault_bump = ctx.bumps.vault;
        Ok(())
    }

    /// Admin updates the config (agent key, rate, cap, windows, exposure ratio).
    /// Existing policies keep the cap, expiry and attestation gap they were created with.
    /// It also counts as a rate update, so the admin can override the agent's rate.
    pub fn update_pool(ctx: Context<UpdatePool>, params: PoolParams) -> Result<()> {
        params.validate()?;
        let pool = &mut ctx.accounts.pool;
        require!(params.currency == pool.currency, CashDiffError::CurrencyChange);
        pool.apply(&params);
        pool.rate_updated_ts = Clock::get()?.unix_timestamp;
        Ok(())
    }

    /// The agent posts the market TRY→USDC rate (docs/INTERFACES.md §11). One update may move
    /// the rate by at most `max_rate_change_bps`; a bigger jump needs the admin (`update_pool`).
    pub fn update_rate(ctx: Context<UpdateRate>, kurus_per_usdc: u64) -> Result<()> {
        require!(kurus_per_usdc > 0, CashDiffError::InvalidRate);
        let pool = &mut ctx.accounts.pool;
        require!(pool.rate_change_ok(kurus_per_usdc), CashDiffError::RateChangeTooLarge);
        let previous = pool.kurus_per_usdc;
        pool.kurus_per_usdc = kurus_per_usdc;
        pool.rate_updated_ts = Clock::get()?.unix_timestamp;
        emit!(RateUpdated {
            previous_kurus_per_usdc: previous,
            kurus_per_usdc,
            updated_ts: pool.rate_updated_ts,
        });
        Ok(())
    }

    /// One-time: grows a pool created before the live rate to the current layout, so the
    /// upgraded program can read it. Sets the rate limits and marks the current rate as fresh.
    pub fn migrate_pool(
        ctx: Context<MigratePool>,
        max_rate_change_bps: u16,
        max_rate_age_secs: i64,
    ) -> Result<()> {
        let info = ctx.accounts.pool.to_account_info();
        require!(info.data_len() == POOL_V1_LEN, CashDiffError::AlreadyMigrated);
        require!(
            max_rate_change_bps > 0
                && max_rate_change_bps as u64 <= BPS_DENOM
                && max_rate_age_secs > 0,
            CashDiffError::InvalidParams
        );

        let new_len = 8 + Pool::INIT_SPACE;
        let rent = Rent::get()?.minimum_balance(new_len);
        let missing = rent.saturating_sub(info.lamports());
        if missing > 0 {
            system_program::transfer(
                CpiContext::new(
                    ctx.accounts.system_program.to_account_info(),
                    system_program::Transfer {
                        from: ctx.accounts.admin.to_account_info(),
                        to: info.clone(),
                    },
                ),
                missing,
            )?;
        }
        info.resize(new_len)?; // the new bytes are zero

        // Now it deserializes (this also checks the discriminator).
        let mut pool = Pool::try_deserialize(&mut &info.try_borrow_data()?[..])?;
        require_keys_eq!(pool.admin, ctx.accounts.admin.key(), CashDiffError::UnauthorizedAdmin);
        pool.rate_updated_ts = Clock::get()?.unix_timestamp;
        pool.max_rate_change_bps = max_rate_change_bps;
        pool.max_rate_age_secs = max_rate_age_secs;
        pool.try_serialize(&mut &mut info.try_borrow_mut_data()?[..])?;
        Ok(())
    }

    /// LP deposit: mints shares at the current share price (1:1 for the first deposit).
    pub fn deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> {
        require!(amount > 0, CashDiffError::ZeroAmount);
        let pool = &mut ctx.accounts.pool;
        let shares = if pool.total_shares == 0 {
            // Can't happen while `contribute` needs shares (the last withdrawal takes all
            // reserves), but 1:1 shares here would hand the depositor money that isn't theirs.
            require!(pool.reserves == 0, CashDiffError::PoolNotEmpty);
            require!(amount >= MIN_FIRST_DEPOSIT, CashDiffError::DepositTooSmall);
            amount
        } else {
            // Shares exist but are worth nothing: a new deposit would be shared with them.
            require!(pool.reserves > 0, CashDiffError::PoolDepleted);
            mul_div(amount, pool.total_shares, pool.reserves)?
        };
        require!(shares > 0, CashDiffError::ZeroShares);

        token::transfer(
            CpiContext::new(
                ctx.accounts.token_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.depositor_token.to_account_info(),
                    to: ctx.accounts.vault.to_account_info(),
                    authority: ctx.accounts.depositor.to_account_info(),
                },
            ),
            amount,
        )?;

        let position = &mut ctx.accounts.position;
        position.pool = pool.key();
        position.owner = ctx.accounts.depositor.key();
        position.bump = ctx.bumps.position;
        position.shares = add(position.shares, shares)?;
        pool.total_shares = add(pool.total_shares, shares)?;
        pool.reserves = add(pool.reserves, amount)?;

        emit!(PoolFunded {
            from: ctx.accounts.depositor.key(),
            amount,
            shares,
            reserves: pool.reserves,
        });
        Ok(())
    }

    /// LP withdrawal: burns shares for their USDC value, if the exposure limit still holds.
    pub fn withdraw(ctx: Context<Withdraw>, shares: u64) -> Result<()> {
        require!(shares > 0, CashDiffError::ZeroAmount);
        let position = &mut ctx.accounts.position;
        require!(position.shares >= shares, CashDiffError::InsufficientShares);

        let pool = &mut ctx.accounts.pool;
        let amount = mul_div(shares, pool.reserves, pool.total_shares)?;
        let new_reserves = sub(pool.reserves, amount)?;
        require!(
            pool.exposure_ok(pool.outstanding_exposure, new_reserves),
            CashDiffError::ExposureLimit
        );

        position.shares = sub(position.shares, shares)?;
        pool.total_shares = sub(pool.total_shares, shares)?;
        pool.reserves = new_reserves;

        pay_from_vault(
            pool,
            &ctx.accounts.vault,
            &ctx.accounts.owner_token,
            &ctx.accounts.token_program,
            amount,
        )?;

        emit!(PoolWithdrawn {
            to: ctx.accounts.owner.key(),
            amount,
            shares,
            reserves: pool.reserves,
        });
        Ok(())
    }

    /// Adds USDC to the pool without minting shares (e.g. affiliate commissions).
    /// This raises the value of existing LP shares. With no shares there's no one to
    /// raise it for, and the next depositor's 1:1 shares would take it, so it's refused.
    pub fn contribute(ctx: Context<Contribute>, amount: u64) -> Result<()> {
        require!(amount > 0, CashDiffError::ZeroAmount);
        require!(ctx.accounts.pool.total_shares > 0, CashDiffError::NoShares);
        token::transfer(
            CpiContext::new(
                ctx.accounts.token_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.contributor_token.to_account_info(),
                    to: ctx.accounts.vault.to_account_info(),
                    authority: ctx.accounts.contributor.to_account_info(),
                },
            ),
            amount,
        )?;
        let pool = &mut ctx.accounts.pool;
        pool.reserves = add(pool.reserves, amount)?;
        emit!(PoolFunded {
            from: ctx.accounts.contributor.key(),
            amount,
            shares: 0,
            reserves: pool.reserves,
        });
        Ok(())
    }

    /// Creates a policy. The agent signs, using the price it observed at purchase time.
    /// `user` only receives the payout and doesn't sign.
    pub fn create_policy(
        ctx: Context<CreatePolicy>,
        user: Pubkey,
        product_hash: [u8; 32],
        order_ref_hash: [u8; 32],
        purchase_price: u64,
    ) -> Result<()> {
        require!(purchase_price > 0, CashDiffError::ZeroAmount);
        let pool = &mut ctx.accounts.pool;
        let cap_usdc = pool.cap_usdc;
        let new_exposure = add(pool.outstanding_exposure, cap_usdc)?;
        require!(
            pool.exposure_ok(new_exposure, pool.reserves),
            CashDiffError::ExposureLimit
        );

        let now = Clock::get()?.unix_timestamp;
        let policy = &mut ctx.accounts.policy;
        policy.user = user;
        policy.product_hash = product_hash;
        policy.order_ref_hash = order_ref_hash;
        policy.purchase_price = purchase_price;
        policy.currency = pool.currency;
        policy.cap_usdc = cap_usdc;
        policy.premium = 0;
        policy.start_ts = now;
        policy.expiry_ts = now
            .checked_add(pool.policy_duration_secs)
            .ok_or(CashDiffError::MathOverflow)?;
        policy.min_attestation_gap_secs = pool.min_attestation_gap_secs;
        policy.status = PolicyStatus::Active;
        policy.payout_usdc = 0;
        policy.bump = ctx.bumps.policy;

        pool.outstanding_exposure = new_exposure;
        pool.policy_count = add(pool.policy_count, 1)?;

        emit!(PolicyCreated {
            policy: policy.key(),
            user,
            product_hash,
            order_ref_hash,
            purchase_price,
            cap_usdc,
            start_ts: policy.start_ts,
            expiry_ts: policy.expiry_ts,
        });
        Ok(())
    }

    /// Stores an agent-signed price observation on-chain.
    pub fn submit_attestation(
        ctx: Context<SubmitAttestation>,
        product_hash: [u8; 32],
        price: u64,
        observed_ts: i64,
    ) -> Result<()> {
        require!(price > 0, CashDiffError::ZeroAmount);
        let now = Clock::get()?.unix_timestamp;
        require!(
            observed_ts <= now + MAX_FUTURE_SKEW_SECS
                && observed_ts >= now - MAX_ATTESTATION_AGE_SECS,
            CashDiffError::BadObservedTs
        );

        let a = &mut ctx.accounts.attestation;
        a.agent = ctx.accounts.agent.key();
        a.product_hash = product_hash;
        a.price = price;
        a.currency = ctx.accounts.pool.currency;
        a.observed_ts = observed_ts;
        a.bump = ctx.bumps.attestation;

        emit!(AttestationSubmitted {
            attestation: a.key(),
            product_hash,
            price,
            observed_ts,
        });
        Ok(())
    }

    /// Pays the price difference for two attestations that show a lower price at least
    /// the policy's gap apart. Only the agent or the policy's user can call it, so a
    /// third party can't settle a policy on a worse pair than the one the user is owed.
    /// The program can't see what the price did between the two attestations: the agent
    /// closes stale attestations when a price recovers (docs/INTERFACES.md section 4).
    pub fn claim(ctx: Context<Claim>) -> Result<()> {
        let pool = &mut ctx.accounts.pool;
        let policy = &mut ctx.accounts.policy;
        let a = &ctx.accounts.attestation_a;
        let b = &ctx.accounts.attestation_b;

        require!(policy.status == PolicyStatus::Active, CashDiffError::PolicyNotActive);
        // Pay at the current rate only: a stopped agent can't leave an old one in place.
        let rate_age = Clock::get()?
            .unix_timestamp
            .checked_sub(pool.rate_updated_ts)
            .ok_or(CashDiffError::MathOverflow)?;
        require!(rate_age <= pool.max_rate_age_secs, CashDiffError::RateStale);
        for att in [a, b] {
            require!(
                att.product_hash == policy.product_hash
                    && att.currency == policy.currency
                    && att.agent == pool.agent,
                CashDiffError::AttestationMismatch
            );
            require!(att.price < policy.purchase_price, CashDiffError::NoPriceDrop);
        }
        require!(
            a.observed_ts > policy.start_ts && b.observed_ts <= policy.expiry_ts,
            CashDiffError::AttestationOutsideWindow
        );
        // Checked, not plain subtraction: b may be earlier than a.
        let gap = b
            .observed_ts
            .checked_sub(a.observed_ts)
            .ok_or(CashDiffError::MathOverflow)?;
        require!(
            gap >= policy.min_attestation_gap_secs,
            CashDiffError::AttestationGapTooShort
        );

        // Pay on the higher of the two lower prices: the drop that held for the whole gap.
        let attested_price = a.price.max(b.price);
        let diff = policy.purchase_price - attested_price;
        let payout_usdc = pool.to_usdc_capped(diff, policy.cap_usdc);
        require!(payout_usdc > 0, CashDiffError::NoPriceDrop);

        policy.status = PolicyStatus::Paid;
        policy.payout_usdc = payout_usdc;
        pool.outstanding_exposure = sub(pool.outstanding_exposure, policy.cap_usdc)?;
        pool.reserves = sub(pool.reserves, payout_usdc)?;
        pool.total_paid = add(pool.total_paid, payout_usdc)?;

        pay_from_vault(
            pool,
            &ctx.accounts.vault,
            &ctx.accounts.user_token,
            &ctx.accounts.token_program,
            payout_usdc,
        )?;

        emit!(ClaimPaid {
            policy: policy.key(),
            user: policy.user,
            attestation_a: a.key(),
            attestation_b: b.key(),
            attested_price,
            payout_usdc,
        });
        Ok(())
    }

    /// Closes out a policy whose window and claim grace period have passed, and
    /// releases its exposure. Permissionless.
    pub fn expire_policy(ctx: Context<ExpirePolicy>) -> Result<()> {
        let pool = &mut ctx.accounts.pool;
        let policy = &mut ctx.accounts.policy;
        require!(policy.status == PolicyStatus::Active, CashDiffError::PolicyNotActive);
        let expirable_at = policy
            .expiry_ts
            .checked_add(pool.claim_grace_secs)
            .ok_or(CashDiffError::MathOverflow)?;
        require!(
            Clock::get()?.unix_timestamp > expirable_at,
            CashDiffError::PolicyNotExpired
        );
        policy.status = PolicyStatus::Expired;
        pool.outstanding_exposure = sub(pool.outstanding_exposure, policy.cap_usdc)?;
        emit!(PolicyExpired {
            policy: policy.key(),
            user: policy.user,
        });
        Ok(())
    }

    /// Agent closes an attestation and gets the rent back: either one no active policy
    /// needs any more, or a stale one after the price went back up.
    pub fn close_attestation(_ctx: Context<CloseAttestation>) -> Result<()> {
        Ok(())
    }
}

// ---------- helpers ----------

fn add(a: u64, b: u64) -> Result<u64> {
    a.checked_add(b).ok_or(error!(CashDiffError::MathOverflow))
}

fn sub(a: u64, b: u64) -> Result<u64> {
    a.checked_sub(b).ok_or(error!(CashDiffError::MathOverflow))
}

/// a * b / c, rounded down.
fn mul_div(a: u64, b: u64, c: u64) -> Result<u64> {
    require!(c > 0, CashDiffError::MathOverflow);
    let v = (a as u128) * (b as u128) / (c as u128);
    u64::try_from(v).map_err(|_| error!(CashDiffError::MathOverflow))
}

fn pay_from_vault<'info>(
    pool: &Account<'info, Pool>,
    vault: &Account<'info, TokenAccount>,
    to: &Account<'info, TokenAccount>,
    token_program: &Program<'info, Token>,
    amount: u64,
) -> Result<()> {
    let seeds: &[&[u8]] = &[POOL_SEED, &[pool.bump]];
    token::transfer(
        CpiContext::new_with_signer(
            token_program.to_account_info(),
            Transfer {
                from: vault.to_account_info(),
                to: to.to_account_info(),
                authority: pool.to_account_info(),
            },
            &[seeds],
        ),
        amount,
    )
}

// ---------- accounts ----------

#[derive(Accounts)]
pub struct InitializePool<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,
    #[account(init, payer = admin, space = 8 + Pool::INIT_SPACE, seeds = [POOL_SEED], bump)]
    pub pool: Account<'info, Pool>,
    #[account(constraint = usdc_mint.decimals == USDC_DECIMALS @ CashDiffError::BadMintDecimals)]
    pub usdc_mint: Account<'info, Mint>,
    #[account(
        init, payer = admin,
        seeds = [VAULT_SEED, pool.key().as_ref()], bump,
        token::mint = usdc_mint, token::authority = pool,
    )]
    pub vault: Account<'info, TokenAccount>,
    /// This program, to find its ProgramData account.
    #[account(
        constraint = program.programdata_address()? == Some(program_data.key())
            @ CashDiffError::NotUpgradeAuthority
    )]
    pub program: Program<'info, crate::program::Cashdiff>,
    /// Proves `admin` is the upgrade authority, so nobody can front-run the setup.
    #[account(
        constraint = program_data.upgrade_authority_address == Some(admin.key())
            @ CashDiffError::NotUpgradeAuthority
    )]
    pub program_data: Account<'info, ProgramData>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct UpdatePool<'info> {
    pub admin: Signer<'info>,
    #[account(mut, seeds = [POOL_SEED], bump = pool.bump, has_one = admin)]
    pub pool: Account<'info, Pool>,
}

#[derive(Accounts)]
pub struct UpdateRate<'info> {
    #[account(mut, seeds = [POOL_SEED], bump = pool.bump)]
    pub pool: Account<'info, Pool>,
    #[account(address = pool.agent @ CashDiffError::UnauthorizedAgent)]
    pub agent: Signer<'info>,
}

#[derive(Accounts)]
pub struct MigratePool<'info> {
    /// Pays the extra rent. Must be the pool's admin (checked after the resize).
    #[account(mut)]
    pub admin: Signer<'info>,
    /// CHECK: an old-layout pool can't be deserialized as `Pool` until it's resized. The
    /// seeds pin the address, `owner` the program; `migrate_pool` checks the discriminator
    /// and the admin.
    #[account(mut, seeds = [POOL_SEED], bump, owner = crate::ID)]
    pub pool: UncheckedAccount<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Deposit<'info> {
    #[account(mut)]
    pub depositor: Signer<'info>,
    #[account(mut, seeds = [POOL_SEED], bump = pool.bump)]
    pub pool: Account<'info, Pool>,
    #[account(mut, address = pool.vault)]
    pub vault: Account<'info, TokenAccount>,
    #[account(
        init_if_needed, payer = depositor, space = 8 + LpPosition::INIT_SPACE,
        seeds = [LP_SEED, pool.key().as_ref(), depositor.key().as_ref()], bump,
    )]
    pub position: Account<'info, LpPosition>,
    #[account(mut, token::mint = pool.usdc_mint, token::authority = depositor)]
    pub depositor_token: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Withdraw<'info> {
    pub owner: Signer<'info>,
    #[account(mut, seeds = [POOL_SEED], bump = pool.bump)]
    pub pool: Account<'info, Pool>,
    #[account(mut, address = pool.vault)]
    pub vault: Account<'info, TokenAccount>,
    #[account(
        mut,
        seeds = [LP_SEED, pool.key().as_ref(), owner.key().as_ref()], bump = position.bump,
    )]
    pub position: Account<'info, LpPosition>,
    #[account(mut, token::mint = pool.usdc_mint, token::authority = owner)]
    pub owner_token: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct Contribute<'info> {
    pub contributor: Signer<'info>,
    #[account(mut, seeds = [POOL_SEED], bump = pool.bump)]
    pub pool: Account<'info, Pool>,
    #[account(mut, address = pool.vault)]
    pub vault: Account<'info, TokenAccount>,
    #[account(mut, token::mint = pool.usdc_mint, token::authority = contributor)]
    pub contributor_token: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
#[instruction(user: Pubkey, product_hash: [u8; 32], order_ref_hash: [u8; 32])]
pub struct CreatePolicy<'info> {
    #[account(mut, seeds = [POOL_SEED], bump = pool.bump)]
    pub pool: Account<'info, Pool>,
    #[account(address = pool.agent @ CashDiffError::UnauthorizedAgent)]
    pub agent: Signer<'info>,
    /// Pays rent for the policy account. Normally the agent itself.
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(
        init, payer = payer, space = 8 + Policy::INIT_SPACE,
        seeds = [POLICY_SEED, order_ref_hash.as_ref()], bump,
    )]
    pub policy: Account<'info, Policy>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(product_hash: [u8; 32], price: u64, observed_ts: i64)]
pub struct SubmitAttestation<'info> {
    #[account(seeds = [POOL_SEED], bump = pool.bump)]
    pub pool: Account<'info, Pool>,
    #[account(mut, address = pool.agent @ CashDiffError::UnauthorizedAgent)]
    pub agent: Signer<'info>,
    #[account(
        init, payer = agent, space = 8 + PriceAttestation::INIT_SPACE,
        seeds = [ATTESTATION_SEED, product_hash.as_ref(), &observed_ts.to_le_bytes()], bump,
    )]
    pub attestation: Account<'info, PriceAttestation>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Claim<'info> {
    /// The pool agent or the policy's user.
    #[account(
        constraint = claimer.key() == pool.agent || claimer.key() == policy.user
            @ CashDiffError::UnauthorizedClaimer
    )]
    pub claimer: Signer<'info>,
    #[account(mut, seeds = [POOL_SEED], bump = pool.bump)]
    pub pool: Account<'info, Pool>,
    #[account(mut, address = pool.vault)]
    pub vault: Account<'info, TokenAccount>,
    #[account(mut)]
    pub policy: Account<'info, Policy>,
    /// The earlier attestation.
    pub attestation_a: Account<'info, PriceAttestation>,
    /// The later attestation, at least the policy's gap after `attestation_a`.
    pub attestation_b: Account<'info, PriceAttestation>,
    /// The policy user's USDC account. Create the ATA before calling claim.
    #[account(mut, token::mint = pool.usdc_mint, token::authority = policy.user)]
    pub user_token: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct ExpirePolicy<'info> {
    #[account(mut, seeds = [POOL_SEED], bump = pool.bump)]
    pub pool: Account<'info, Pool>,
    #[account(mut)]
    pub policy: Account<'info, Policy>,
}

#[derive(Accounts)]
pub struct CloseAttestation<'info> {
    #[account(seeds = [POOL_SEED], bump = pool.bump)]
    pub pool: Account<'info, Pool>,
    #[account(mut, address = pool.agent @ CashDiffError::UnauthorizedAgent)]
    pub agent: Signer<'info>,
    #[account(mut, close = agent)]
    pub attestation: Account<'info, PriceAttestation>,
}

// ---------- events ----------

#[event]
pub struct PoolFunded {
    pub from: Pubkey,
    pub amount: u64,
    /// 0 for contributions.
    pub shares: u64,
    pub reserves: u64,
}

#[event]
pub struct PoolWithdrawn {
    pub to: Pubkey,
    pub amount: u64,
    pub shares: u64,
    pub reserves: u64,
}

#[event]
pub struct PolicyCreated {
    pub policy: Pubkey,
    pub user: Pubkey,
    pub product_hash: [u8; 32],
    pub order_ref_hash: [u8; 32],
    pub purchase_price: u64,
    pub cap_usdc: u64,
    pub start_ts: i64,
    pub expiry_ts: i64,
}

#[event]
pub struct AttestationSubmitted {
    pub attestation: Pubkey,
    pub product_hash: [u8; 32],
    pub price: u64,
    pub observed_ts: i64,
}

#[event]
pub struct ClaimPaid {
    pub policy: Pubkey,
    pub user: Pubkey,
    pub attestation_a: Pubkey,
    pub attestation_b: Pubkey,
    pub attested_price: u64,
    pub payout_usdc: u64,
}

#[event]
pub struct PolicyExpired {
    pub policy: Pubkey,
    pub user: Pubkey,
}

#[event]
pub struct RateUpdated {
    pub previous_kurus_per_usdc: u64,
    pub kurus_per_usdc: u64,
    pub updated_ts: i64,
}
