// #17 Fills a demo account with a realistic week (see demoSeed.js): classes, work, meals, the gym, a few tasks
// with estimates and due dates, two past reflections, and the survey answered. Everything goes through the
// same encryption wrapper as the app (crypto.js), so the dashboard shows "enc:v1:..." like for real users.
//
// Sign up the demo account in the app first (any email you control), then from the server folder:
//   node scripts/seed-demo.js demo@example.com           seeds an account that has no tasks or blocks yet
//   node scripts/seed-demo.js demo@example.com --reset   first deletes that account's tasks, blocks,
//                                                        reflections and plan history, then seeds
// It refuses to touch an account that already has data unless --reset is given, so it can't fill a real
// tester's account by mistake. Consent is left for the person signing in to give.
//
// Needs ENCRYPTION_KEY (the same one the server uses) and SUPABASE_SERVICE_ROLE_KEY in server/.env.
import "dotenv/config";
import ws from "ws";
import { createClient } from "@supabase/supabase-js";
import { encryptionKey, withEncryption } from "../crypto.js";
import { demoWeek } from "../demoSeed.js";

const email = process.argv[2]?.toLowerCase();
const reset = process.argv.includes("--reset");
if (!email || !email.includes("@")) {
  console.error("Usage: node scripts/seed-demo.js <email of the demo account> [--reset]");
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
const admin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false }, realtime: { transport: ws } },
);
const db = withEncryption(admin, key);

function fail(what, error) {
  console.error(`Could not ${what}:`, error.message ?? error);
  process.exit(1);
}

// The account's id, found by email.
async function findUser() {
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail("list accounts", error);
    const user = data.users.find((u) => u.email?.toLowerCase() === email);
    if (user) return user;
    if (data.users.length < 200) return null;
  }
}

const user = await findUser();
if (!user) {
  console.error(`No account with the email ${email}. Sign it up in the app first.`);
  process.exit(1);
}
const userId = user.id;

const PERSONAL_TABLES = ["time_blocks", "time_block_series", "tasks", "reflections", "schedule_events", "user_learning_events", "preference_refreshes"];

if (reset) {
  // Blocks first (they point at tasks and series). Linked calendars and their events are left alone.
  for (const table of PERSONAL_TABLES) {
    let q = db.from(table).delete().eq("user_id", userId);
    if (table === "time_blocks") q = q.is("feed_id", null);
    const { error } = await q;
    if (error) fail(`clear ${table}`, error);
  }
} else {
  for (const table of ["tasks", "time_blocks", "reflections"]) {
    const { count, error } = await db
      .from(table)
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);
    if (error) fail(`check ${table}`, error);
    if (count > 0) {
      console.error(
        `${email} already has ${table}. Run again with --reset to replace them (this deletes that account's data).`,
      );
      process.exit(1);
    }
  }
}

const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local
const week = demoWeek(today);
const now = new Date().toISOString();

const { error: profileError } = await db.from("profiles").upsert(
  {
    id: userId,
    name: "Demo Student",
    survey: week.survey,
    survey_updated_at: now,
    // Worked out again from the survey on the first "Suggest a plan".
    scheduler_preferences: null,
    preferences_updated_at: null,
  },
  { onConflict: "id" },
);
if (profileError) fail("save the profile", profileError);

const { data: tasks, error: taskError } = await db
  .from("tasks")
  .insert(week.tasks.map((t) => ({ user_id: userId, ...t })))
  .select("id, title");
if (taskError) fail("add the tasks", taskError);
// Inserted rows come back in order, but match by title to be safe.
const taskIds = week.tasks.map((t) => tasks.find((row) => row.title === t.title)?.id);

const blocks = [...week.blocks, ...week.sessions(taskIds)];
const { error: blockError } = await db
  .from("time_blocks")
  .insert(blocks.map((b) => ({ user_id: userId, ...b })));
if (blockError) fail("add the blocks", blockError);

const { error: reflectionError } = await db
  .from("reflections")
  .upsert(
    week.reflections.map((r) => ({ user_id: userId, ...r })),
    { onConflict: "user_id,date" },
  );
if (reflectionError) fail("add the reflections", reflectionError);

console.log(
  `Seeded ${email}: ${week.tasks.length} tasks, ${blocks.length} blocks for the week of ${today}, ` +
    `${week.reflections.length} reflections, survey answered. Consent is asked on first sign-in.`,
);
