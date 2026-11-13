// #30 How often users pick option 1, 2 or 3 of "Suggest a plan", and which style, per preference version.
// Used by scripts/choice-stats.js; kept apart so it can be tested without a database.
//
// accepts:   plan_accepted schedule_events rows, decrypted: { user_id, created_at, details: { chosen, options } }
//            (chosen is 0-based; options are the styles shown, best first)
// refreshes: preference_refreshes rows: { user_id, created_at, source, model_version }
//
// The version a pick counts under is the one that was on the profile at that moment: the user's latest
// refresh that was saved (source 'rules' or 'model'; a 'fallback' row means the rules stayed) at or before
// the pick. Picks from before that user's first logged refresh count as "before logging".

export const BEFORE_LOGGING = "before logging";

function versionAt(saved, userId, at) {
  let version = BEFORE_LOGGING;
  for (const r of saved.get(userId) ?? []) {
    if (r.created_at > at) break;
    version = r.model_version ?? r.source;
  }
  return version;
}

export function choiceStats(accepts, refreshes) {
  // Each user's saved refreshes, oldest first. Timestamps are ISO strings from the same database, so they
  // compare as text once normalised to Date order.
  const saved = new Map();
  for (const r of [...refreshes]
    .filter((r) => r.source === "rules" || r.source === "model")
    .map((r) => ({ ...r, created_at: new Date(r.created_at).toISOString() }))
    .sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    if (!saved.has(r.user_id)) saved.set(r.user_id, []);
    saved.get(r.user_id).push(r);
  }

  const byVersion = new Map();
  let skipped = 0;
  for (const a of accepts) {
    const { chosen, options } = a.details ?? {};
    if (!Number.isInteger(chosen) || !Array.isArray(options) || !options[chosen]) {
      skipped++;
      continue;
    }
    const at = new Date(a.created_at).toISOString();
    const version = versionAt(saved, a.user_id, at);
    if (!byVersion.has(version))
      byVersion.set(version, {
        version,
        picks: 0,
        users: new Set(),
        option: { 1: 0, 2: 0, 3: 0 },
        style: {},
        shown: {},
      });
    const v = byVersion.get(version);
    v.picks++;
    v.users.add(a.user_id);
    v.option[chosen + 1] = (v.option[chosen + 1] ?? 0) + 1;
    v.style[options[chosen]] = (v.style[options[chosen]] ?? 0) + 1;
    for (const style of options) v.shown[style] = (v.shown[style] ?? 0) + 1;
  }

  const versions = [...byVersion.values()]
    .map((v) => ({ ...v, users: v.users.size }))
    .sort((a, b) => b.picks - a.picks);
  return { versions, skipped };
}

const pct = (n, d) => (d ? `${Math.round((100 * n) / d)}%` : "-");

// The stats as plain text for the terminal.
export function formatChoiceStats({ versions, skipped }) {
  if (versions.length === 0) return "No accepted plans yet.";
  const lines = [];
  for (const v of versions) {
    lines.push(
      `${v.version}: ${v.picks} pick(s) from ${v.users} user(s)`,
      `  option   1: ${v.option[1]} (${pct(v.option[1], v.picks)})   2: ${v.option[2]} (${pct(v.option[2], v.picks)})   3: ${v.option[3]} (${pct(v.option[3], v.picks)})`,
      "  style          picked   shown   picked when shown",
    );
    for (const style of Object.keys(v.shown).sort()) {
      const picked = v.style[style] ?? 0;
      lines.push(
        `  ${style.padEnd(14)} ${String(picked).padStart(6)}   ${String(v.shown[style]).padStart(5)}   ${pct(picked, v.shown[style]).padStart(17)}`,
      );
    }
    lines.push("");
  }
  if (skipped) lines.push(`${skipped} accepted plan(s) had no usable choice and were left out.`);
  return lines.join("\n").trimEnd();
}
