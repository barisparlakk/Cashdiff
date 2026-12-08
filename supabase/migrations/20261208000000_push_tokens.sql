-- Push on payout (docs/INTERFACES.md §15): the Seeker app's Expo push tokens, one row per phone.
-- The agent reads them with the service role and sends one push when a claim is confirmed.
-- KVKK: only the token and the account it belongs to.
create table push_tokens (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references users(id) on delete cascade,
  expo_token  text not null unique check (expo_token ~ '^Expo(nent)?PushToken\[[^\]]+\]$'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index push_tokens_user on push_tokens (user_id);

alter table push_tokens enable row level security;

create policy "read own push tokens"   on push_tokens for select to authenticated using (auth.uid() = user_id);
create policy "delete own push tokens" on push_tokens for delete to authenticated using (auth.uid() = user_id);

-- Inserts go through this function, so a phone that signs in with another account moves its token
-- to that account. A plain insert would hit the unique constraint on a row RLS hides from it.
create function public.register_push_token(token text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  insert into public.push_tokens (user_id, expo_token)
  values (auth.uid(), token)
  on conflict (expo_token) do update set user_id = excluded.user_id, updated_at = now();
end;
$$;

revoke execute on function public.register_push_token(text) from public, anon;
grant execute on function public.register_push_token(text) to authenticated;
