// #30 Prints how often users pick option 1/2/3 of "Suggest a plan" and which style, per preference version
// (see choiceStats.js for how a pick is matched to a version). schedule_events.details is encrypted, so this
// can't be a SQL query on the dashboard.
//
// Needs ENCRYPTION_KEY (the same one the server uses) and SUPABASE_SERVICE_ROLE_KEY in server/.env, since it
// reads every user's rows. It only reads. From the server folder:
//   node scripts/choice-stats.js
//   node scripts/choice-stats.js --since 2026-11-15   only picks made on or after that date
import "dotenv/config";
import ws from "ws";
import { createClient } from "@supabase/supabase-js";
import { decryptDeep, encryptionKey } from "../crypto.js";
import { choiceStats, formatChoiceStats } from "../choiceStats.js";

const PAGE = 1000;
const sinceArg = process.argv.indexOf("--since");
const since = sinceArg > -1 ? process.argv[sinceArg + 1] : null;
if (since !== null && !/^\d{4}-\d{2}-\d{2}$/.test(since ?? "")) {
  console.error("--since needs a date like 2026-11-15");
  process.exit(1);
}

const key = encryptionKey();
if (!key) {
  console.error("ENCRYPTION_KEY is not set in server/.env");
  process.exit(1);
}
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in server/.env");
  process.exit(1);
}
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false }, realtime: { transport: ws } },
);

async function readAll(build) {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await build().range(from, from + PAGE - 1);
    if (error) {
      console.error("Could not read:", error.message);
      process.exit(1);
    }
    rows.push(...data);
    if (data.length < PAGE) break;
  }
  return rows;
}

const accepts = decryptDeep(
  await readAll(() => {
    let q = supabase
      .from("schedule_events")
      .select("user_id, created_at, details")
      .eq("kind", "plan_accepted")
      .order("created_at");
    if (since) q = q.gte("created_at", `${since}T00:00:00Z`);
    return q;
  }),
  key,
);
// Only the version and timing are needed, so the (encrypted) preference JSON isn't read.
const refreshes = await readAll(() =>
  supabase
    .from("preference_refreshes")
    .select("user_id, created_at, source, model_version")
    .order("created_at"),
);

console.log(
  `${accepts.length} accepted plan(s)${since ? ` since ${since}` : ""}, ${refreshes.length} preference refresh(es) logged.\n`,
);
console.log(formatChoiceStats(choiceStats(accepts, refreshes)));
