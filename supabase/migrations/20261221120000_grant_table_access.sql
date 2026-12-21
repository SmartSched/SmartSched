-- Supabase no longer gives the Data API access to new tables on its own: in projects made since
-- 30 May 2026, and for tables added to older projects since 30 Oct 2026, every table needs a grant.
-- Without these, a fresh project set up from these migrations gets "permission denied" on every table.
--   authenticated  the app and the API server (which uses the anon key plus the user's token)
--   service_role   the scripts in server/scripts (choice-stats, encrypt-existing, seed-demo)
-- anon gets nothing: every policy needs auth.uid(), so logged-out requests could never use a table.
-- Row level security still decides which rows each user can see or change; a grant only lets the role
-- reach the table at all. Projects whose tables already had access are unchanged.
-- A new table needs the same two grants in the migration that creates it.

grant select, insert, update, delete on table
  profiles,
  tasks,
  time_blocks,
  time_block_series,
  reflections,
  schedule_events,
  calendar_feeds,
  user_learning_events,
  preference_refreshes
to authenticated;

grant all on table
  profiles,
  tasks,
  time_blocks,
  time_block_series,
  reflections,
  schedule_events,
  calendar_feeds,
  user_learning_events,
  preference_refreshes
to service_role;
