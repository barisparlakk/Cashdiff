-- The purchase check (docs/INTERFACES.md §5, #127): the policy worker can reject a demo-store request
-- whose order the affiliate network never reported, or reported as returned. Adds that reason.
-- Apply before turning on PURCHASE_CHECK=1 in the agent: without it the rejection can't be saved and
-- the request would stay pending. Apply by hand in the SQL Editor (supabase/README.md).

alter table policy_requests drop constraint policy_requests_reason_check;
alter table policy_requests add constraint policy_requests_reason_check check (reason in (
  'price_mismatch', 'exposure_limit', 'fetch_failed', 'not_a_product_page', 'already_protected',
  'purchase_unverified', 'internal_error'
));
