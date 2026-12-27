# Price drops and returns

**Proposal for a merchant pilot, 27 December 2026.** Start with one store, one category and a replay of past orders inside the store’s environment. Keep payments disabled. The interactive receipt on `/stores` illustrates the proposal. It never reads or updates an order.

## What happens today

The [devnet worker](../agent/src/policy-worker.ts) can check a demo sale and mark an active order cancelled when it sees a reversal. This depends on `PURCHASE_CHECK=1`. Vatan and MediaMarkt purchases are self-declared. A product-page price does not verify the buyer, order line or net amount paid.

The [watcher](../agent/src/watch.ts) skips recorded cancellations but can submit a claim before a reversal arrives. The [mock commission system](../demo-store/lib/commission.ts) only reverses a pending sale. Once the commission is confirmed, marking the order returned sends no reversal. An active policy can still pay in that case.

The [program](../program/programs/cashdiff/src/lib.rs) can accept a claim signed by either the agent or the policy wallet. A database change cannot revoke a paid transfer or close an active on-chain policy. Test USDC has no monetary value. Keep the current demo separate from any funded pilot.

## Proposed rule

Record the first qualifying price drop immediately. Show an **estimate** and an expected decision date. Release money only for items the buyer keeps after the applicable return window closes and the store confirms the final order.

| Order event | Shopper sees | Amount eligible for release |
| --- | --- | --- |
| Two units cost ₺1,299 each. A drop to ₺1,149 qualifies. | ₺300 estimated | ₺0 |
| The shopper returns one. | ₺150 estimated | ₺0 |
| The deadline passes with a return still open, or no store confirmation. | Awaiting store review | ₺0 |
| Store confirms one kept unit, all adjustments final. | ₺150 approved | ₺150 once |
| Alternatively, both units were returned before release. | No eligible units | ₺0 |

This example assumes no cap and no earlier credits. Actual caps, funding and payout method would require merchant agreement.

## Verification and release

1. **Verify the order with the store.** Use a merchant-authenticated order page or a short-lived, single-use handoff. Bind the buyer and destination to the merchant, order, line, variant, purchased quantity, delivery, currency and net price after allocated discounts. Give each unit a stable entitlement across accounts, retries and replacement orders. Keep personal and order details off-chain.
2. **Separate qualification from payment.** Both price observations must qualify inside the protection period. Preserve the first pair and the applicable terms even when the return deadline falls later. Use the higher qualifying price for the same variant and seller. Work in integer minor units. For each kept unit, subtract that comparison price and any price credit not already reflected in the net price. Floor at zero, then apply the agreed unit and order caps. A ₺50 earlier price adjustment reduces a ₺150 difference to ₺100.
3. **Check the actual deadline.** Use the store’s current item-level deadline, including delivery date and extensions. Hold open returns, partial refunds, exchanges, chargebacks, disputes and conflicting or missing data. A return requested on time may still be processing when the deadline passes. A timer or an affiliate commission alone cannot clear it. See the [Turkish Ministry of Trade’s distance sales guidance](https://tuketici.ticaret.gov.tr/yayinlar/tuketici-bilgi-rehberi/mesafeli-sozlesmeler-hakkinda-bilgilendirme) for why the applicable facts matter.
4. **Make release conditional.** Require a fresh, authenticated store confirmation of the retained units, credits and order revision after the deadline. In the store’s transaction, check that revision and reserve the adjustment once. A newer return, cancellation or credit invalidates an unpaid approval. Reject duplicate or older events and re-read the authoritative order on gaps. If the store cannot coordinate releases with returns, continue the historical replay only.
5. **Reconcile once.** Use one stable payout ID per entitlement. Persist it before contacting the payment provider. An uncertain response goes to reconciliation, not a second transfer. Query the original payment before retrying with that same ID. A future on-chain implementation would need to check the store’s authorization on every claim path, bind the amount, policy, destination and revision, and consume it once. The current devnet program cannot enforce that gate.

## If the store accepts a return after payment

Prefer testing a **merchant price adjustment on the original payment line**, subject to provider and legal review. If a ₺150 adjustment counts as a partial refund of a ₺1,299 charge, a later full return can refund the remaining ₺1,149. The shopper receives ₺1,299 in total. Verify the original charge and all prior credits in the merchant ledger first. [iyzico’s refund documentation](https://docs.iyzico.com/ek-servisler/iptal-ve-iade) describes transaction-level refund limits. It does not establish that a merchant may net a separate reward against a return.

For a separate reward or wallet payout, keep the buyer’s normal return process intact. Do not debit the wallet or automatically deduct the reward from a refund. Record any overpayment against the original payout ID, reconcile it with the store and cover it from an agreed exception budget. Assign an owner and a hard loss limit before launch. Pause new funded approvals when that limit is reached.

## What to test with the first store

- Walk through the most recent lower-price complaint. Count returns followed by repurchase, actual handling minutes, shipping costs, and credits already issued. If there were no cases, record zero.
- Compare the estimated adjustment cost and late-return exposure with avoidable costs. Keep assumptions about prevented returns separate from measured cases. [The price replay](DROP_ANALYSIS.md) measures price movement, not return behavior.
- Replay discounts, partial returns, replacements, earlier credits, an extension, a last-day claim, out-of-order events, missing confirmation, a cancellation racing release, a timeout after successful payment, and a late exception. Require no duplicate approvals and reconcile every test payout.
- Ask the operations lead who can authorize a replay. Request aggregate results only. Never collect customer records or order numbers through the public feedback form.
