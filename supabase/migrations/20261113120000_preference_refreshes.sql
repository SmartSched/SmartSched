-- #30 One row per preference refresh, so we can see what each user's preferences were, where they came from,
-- and how they changed over the peer test (profiles.scheduler_preferences only holds the latest).
--   source        'rules'    the rules' JSON, saved straight away
--                 'model'    the model's reply, saved over the rules in the background
--                 'fallback' the model was asked but its reply wasn't used, so the rules stayed
--   model_version 'rules-v1', or the model's version (e.g. 'qwen-lora-v1'); null when the model never replied
--   preferences   the preference JSON (encrypted by the server, like profiles.scheduler_preferences, so it
--                 holds an "enc:v1:..." JSON string; null when the model never replied)
--   problems      what schema.clean() had to fix or drop, as a list of short messages
--   model_seconds how long the model took (model and fallback rows only)
-- Cascades from profiles, so "Delete my account and data" removes these too.

create table preference_refreshes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  source text not null check (source in ('rules', 'model', 'fallback')),
  model_version text,
  preferences jsonb,
  problems jsonb not null default '[]'::jsonb check (jsonb_typeof(problems) = 'array'),
  model_seconds numeric
);

create index preference_refreshes_user_created on preference_refreshes (user_id, created_at);

alter table preference_refreshes enable row level security;

create policy "preference_refreshes: owner select" on preference_refreshes
  for select using (auth.uid() = user_id);
create policy "preference_refreshes: owner insert" on preference_refreshes
  for insert with check (auth.uid() = user_id);
