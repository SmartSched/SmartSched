import { describe, expect, it } from "vitest";
import { BEFORE_LOGGING, choiceStats, formatChoiceStats } from "../choiceStats.js";

const pick = (user_id, created_at, chosen, options = ["spaced", "even", "clustered"]) => ({
  user_id,
  created_at,
  details: { week_start: "2026-11-16", chosen, options, removed: 0 },
});
const refresh = (user_id, created_at, source, model_version) => ({
  user_id,
  created_at,
  source,
  model_version,
});

describe("choiceStats", () => {
  it("counts each pick under the version saved on the profile at that moment", () => {
    const refreshes = [
      refresh("a", "2026-11-14T10:00:00Z", "rules", "rules-v1"),
      refresh("a", "2026-11-14T10:01:00Z", "model", "qwen-lora-v1"),
      refresh("a", "2026-11-16T09:00:00Z", "rules", "rules-v1"),
      refresh("a", "2026-11-16T09:01:00Z", "fallback", "qwen-lora-v1"),
      refresh("b", "2026-11-14T12:00:00Z", "rules", "rules-v1"),
    ];
    const accepts = [
      pick("a", "2026-11-13T10:00:00Z", 0), // before a's first refresh
      pick("a", "2026-11-15T10:00:00Z", 1), // model
      pick("a", "2026-11-16T10:00:00Z", 2), // rules again: the model fell back
      pick("b", "2026-11-14T13:00:00Z", 0, ["front_loaded", "even"]),
    ];
    const { versions, skipped } = choiceStats(accepts, refreshes);
    expect(skipped).toBe(0);
    const by = Object.fromEntries(versions.map((v) => [v.version, v]));
    expect(by[BEFORE_LOGGING]).toMatchObject({ picks: 1, option: { 1: 1, 2: 0, 3: 0 } });
    expect(by["qwen-lora-v1"]).toMatchObject({
      picks: 1,
      users: 1,
      option: { 1: 0, 2: 1, 3: 0 },
      style: { even: 1 },
    });
    expect(by["rules-v1"]).toMatchObject({
      picks: 2,
      users: 2,
      option: { 1: 1, 2: 0, 3: 1 },
      style: { clustered: 1, front_loaded: 1 },
      shown: { spaced: 1, even: 2, clustered: 1, front_loaded: 1 },
    });
  });

  it("leaves out picks without a usable choice", () => {
    const { versions, skipped } = choiceStats(
      [pick("a", "2026-11-15T10:00:00Z", 3), { user_id: "a", created_at: "2026-11-15T10:00:00Z", details: {} }],
      [],
    );
    expect(versions).toEqual([]);
    expect(skipped).toBe(2);
  });

  it("prints a table per version", () => {
    const text = formatChoiceStats(
      choiceStats([pick("a", "2026-11-15T10:00:00Z", 0)], [
        refresh("a", "2026-11-14T10:00:00Z", "rules", "rules-v1"),
      ]),
    );
    expect(text).toContain("rules-v1: 1 pick(s) from 1 user(s)");
    expect(text).toContain("1: 1 (100%)");
    expect(text).toMatch(/spaced\s+1\s+1\s+100%/);
    expect(formatChoiceStats({ versions: [], skipped: 0 })).toBe("No accepted plans yet.");
  });
});
