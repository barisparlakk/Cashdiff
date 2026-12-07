-- Front-page feedback form (web/, docs/INTERFACES.md §6). A visitor sends an idea, a bug or a
-- question, with an email only if they want an answer (KVKK: nothing else about them is kept).
-- The web's /api/feedback inserts with the anon key; reading is service-role only.
create table feedback (
  id          bigint generated always as identity primary key,
  kind        text not null check (kind in ('idea', 'bug', 'question')),
  message     text not null check (char_length(message) between 5 and 2000),
  email       text check (email is null or (char_length(email) <= 254 and email like '%_@_%._%')),
  lang        text not null default 'tr' check (lang in ('tr', 'en')),
  created_at  timestamptz not null default now()
);
create index feedback_created on feedback (created_at desc);

alter table feedback enable row level security;

create policy "anyone can send feedback" on feedback for insert to anon, authenticated with check (true);
