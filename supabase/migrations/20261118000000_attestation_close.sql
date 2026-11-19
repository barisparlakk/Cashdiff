-- Drop watcher (agent/src/watch.ts, docs/INTERFACES.md §4).
-- The agent closes attestations on-chain when the price recovers or no active policy needs them;
-- keep the row and record when and how it was closed.
alter table attestations
  add column closed_at timestamptz,
  add column close_tx text;

-- An attestation found on-chain after a crash may have no observation row of its own.
alter table attestations alter column observation_id drop not null;
