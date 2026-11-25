use anchor_lang::prelude::*;

use crate::error::CashDiffError;

pub const BPS_DENOM: u64 = 10_000;
pub const MICRO_USDC_PER_USDC: u64 = 1_000_000;
pub const USDC_DECIMALS: u8 = 6;

/// The single price-protection pool: config plus accounting.
#[account]
#[derive(InitSpace)]
pub struct Pool {
    pub admin: Pubkey,
    /// Only key allowed to co-sign policies and submit price attestations.
    pub agent: Pubkey,
    pub usdc_mint: Pubkey,
    pub vault: Pubkey,
    /// ISO 4217 code of store prices, e.g. b"TRY".
    pub currency: [u8; 3],
    /// Live rate: minor units (kuruş) per 1 USDC, e.g. 5080 = 50.80 TL. Posted by the agent
    /// with `update_rate`, or set by the admin with `update_pool` (docs/INTERFACES.md §11).
    pub kurus_per_usdc: u64,
    /// Max payout per new policy, micro-USDC.
    pub cap_usdc: u64,
    pub policy_duration_secs: i64,
    /// Minimum time between the two attestations a claim needs (the 24h rule).
    pub min_attestation_gap_secs: i64,
    /// How long after expiry a policy can still be claimed before anyone may expire it.
    pub claim_grace_secs: i64,
    /// outstanding_exposure must stay <= reserves * max_exposure_ratio_bps / 10_000.
    pub max_exposure_ratio_bps: u16,
    pub total_shares: u64,
    /// Micro-USDC owned by the pool, tracked here rather than read from the vault.
    pub reserves: u64,
    /// Sum of caps of active policies, micro-USDC.
    pub outstanding_exposure: u64,
    pub total_paid: u64,
    pub policy_count: u64,
    pub bump: u8,
    pub vault_bump: u8,
    // Live rate (added Nov 21). Kept last so a pool created before can be grown in place
    // by `migrate_pool` without moving the fields above.
    /// Chain time when `kurus_per_usdc` was last set.
    pub rate_updated_ts: i64,
    /// Largest change one `update_rate` may make, in bps of the current rate (500 = 5%).
    pub max_rate_change_bps: u16,
    /// `claim` fails with `RateStale` once the rate is older than this.
    pub max_rate_age_secs: i64,
}

/// Size of a pool account created before the live-rate fields (`migrate_pool` grows it).
pub const POOL_V1_LEN: usize = 8 + Pool::INIT_SPACE - (8 + 2 + 8);

impl Pool {
    /// True if `exposure` is allowed with `reserves` in the pool.
    pub fn exposure_ok(&self, exposure: u64, reserves: u64) -> bool {
        (exposure as u128) * (BPS_DENOM as u128)
            <= (reserves as u128) * (self.max_exposure_ratio_bps as u128)
    }

    /// Converts a price difference in minor units to micro-USDC, rounding down, and caps it.
    /// The cap applies before narrowing to u64, so a huge difference pays the cap.
    pub fn to_usdc_capped(&self, minor_units: u64, cap: u64) -> u64 {
        let v = (minor_units as u128) * (MICRO_USDC_PER_USDC as u128)
            / (self.kurus_per_usdc as u128);
        v.min(cap as u128) as u64
    }

    pub fn apply(&mut self, p: &PoolParams) {
        self.agent = p.agent;
        self.currency = p.currency;
        self.kurus_per_usdc = p.kurus_per_usdc;
        self.cap_usdc = p.cap_usdc;
        self.policy_duration_secs = p.policy_duration_secs;
        self.min_attestation_gap_secs = p.min_attestation_gap_secs;
        self.claim_grace_secs = p.claim_grace_secs;
        self.max_exposure_ratio_bps = p.max_exposure_ratio_bps;
        self.max_rate_change_bps = p.max_rate_change_bps;
        self.max_rate_age_secs = p.max_rate_age_secs;
    }

    /// True if moving the rate to `new_rate` stays within `max_rate_change_bps`.
    pub fn rate_change_ok(&self, new_rate: u64) -> bool {
        (self.kurus_per_usdc.abs_diff(new_rate) as u128) * (BPS_DENOM as u128)
            <= (self.kurus_per_usdc as u128) * (self.max_rate_change_bps as u128)
    }
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct PoolParams {
    pub agent: Pubkey,
    pub currency: [u8; 3],
    pub kurus_per_usdc: u64,
    pub cap_usdc: u64,
    pub policy_duration_secs: i64,
    pub min_attestation_gap_secs: i64,
    pub claim_grace_secs: i64,
    pub max_exposure_ratio_bps: u16,
    pub max_rate_change_bps: u16,
    pub max_rate_age_secs: i64,
}

impl PoolParams {
    pub fn validate(&self) -> Result<()> {
        require!(
            self.currency.iter().all(|c| c.is_ascii_uppercase()),
            CashDiffError::InvalidParams
        );
        require!(self.kurus_per_usdc > 0, CashDiffError::InvalidParams);
        require!(self.cap_usdc > 0, CashDiffError::InvalidParams);
        require!(self.policy_duration_secs > 0, CashDiffError::InvalidParams);
        require!(self.min_attestation_gap_secs > 0, CashDiffError::InvalidParams);
        require!(self.claim_grace_secs >= 0, CashDiffError::InvalidParams);
        require!(
            self.max_exposure_ratio_bps > 0 && self.max_exposure_ratio_bps as u64 <= BPS_DENOM,
            CashDiffError::InvalidParams
        );
        require!(
            self.max_rate_change_bps > 0 && self.max_rate_change_bps as u64 <= BPS_DENOM,
            CashDiffError::InvalidParams
        );
        require!(self.max_rate_age_secs > 0, CashDiffError::InvalidParams);
        Ok(())
    }
}

/// A liquidity provider's share of the pool.
#[account]
#[derive(InitSpace)]
pub struct LpPosition {
    pub pool: Pubkey,
    pub owner: Pubkey,
    pub shares: u64,
    pub bump: u8,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace, Debug)]
pub enum PolicyStatus {
    Active,
    Paid,
    Expired,
}

/// One protected purchase.
#[account]
#[derive(InitSpace)]
pub struct Policy {
    /// Wallet that gets paid. Not a signer: the agent creates the policy.
    pub user: Pubkey,
    /// sha256(normalized product URL).
    pub product_hash: [u8; 32],
    /// sha256(store + ":" + order_id).
    pub order_ref_hash: [u8; 32],
    /// Minor units, as observed by the agent at purchase time.
    pub purchase_price: u64,
    pub currency: [u8; 3],
    /// Max payout, micro-USDC.
    pub cap_usdc: u64,
    /// Always 0 for now (no premiums).
    pub premium: u64,
    pub start_ts: i64,
    pub expiry_ts: i64,
    /// The 24h rule for this policy, copied from the pool at creation.
    pub min_attestation_gap_secs: i64,
    pub status: PolicyStatus,
    /// Micro-USDC paid out (0 until paid).
    pub payout_usdc: u64,
    pub bump: u8,
}

/// A price observation signed by the agent.
#[account]
#[derive(InitSpace)]
pub struct PriceAttestation {
    pub agent: Pubkey,
    pub product_hash: [u8; 32],
    /// Minor units.
    pub price: u64,
    pub currency: [u8; 3],
    pub observed_ts: i64,
    pub bump: u8,
}
