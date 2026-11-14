# supabase/

Database schema for CashDiff. The contract is `docs/INTERFACES.md` (section 6).

- `migrations/`: SQL migrations, applied in filename order.

## Apply

With the Supabase CLI, linked to the project:

```bash
supabase link --project-ref <project-ref>
supabase db push
```

Or paste the migration into the Supabase SQL editor.

## Rules

- Prices are `bigint` kuruş. USDC is `bigint` micro-USDC. Never floats.
- No names or postal addresses anywhere (KVKK). Raw order IDs aren't stored, only `order_ref_hash`.
- The agent uses the service-role key, which bypasses RLS. The browser and extension only ever use the anon key.
