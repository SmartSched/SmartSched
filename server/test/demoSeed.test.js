import { describe, expect, it } from "vitest";
import { addDays, demoWeek, mondayOf } from "../demoSeed.js";

describe("demoWeek", () => {
  const today = "2026-11-13"; // a Friday
  const week = demoWeek(today);

  it("fills Monday to Sunday of today's week", () => {
    expect(mondayOf(today)).toBe("2026-11-09");
    expect(mondayOf("2026-11-15")).toBe("2026-11-09"); // Sunday
    expect(mondayOf("2026-11-09")).toBe("2026-11-09");
    const dates = new Set(week.blocks.map((b) => b.date));
    for (let i = 0; i < 7; i++) expect(dates.has(addDays("2026-11-09", i))).toBe(true);
    expect(week.blocks.some((b) => b.type === "class")).toBe(true);
    expect(week.blocks.some((b) => b.type === "work")).toBe(true);
  });

  it("never puts two fixed blocks on top of each other", () => {
    const byDate = {};
    for (const b of week.blocks) (byDate[b.date] ??= []).push(b);
    for (const blocks of Object.values(byDate)) {
      const sorted = [...blocks].sort((a, b) => a.start_time.localeCompare(b.start_time));
      for (let i = 1; i < sorted.length; i++)
        expect(sorted[i].start_time >= sorted[i - 1].end_time).toBe(true);
    }
  });

  it("has open tasks with estimates and future due dates, and two finished ones", () => {
    const open = week.tasks.filter((t) => !t.completed);
    const done = week.tasks.filter((t) => t.completed);
    expect(open.length).toBeGreaterThanOrEqual(4);
    expect(done).toHaveLength(2);
    for (const t of week.tasks) {
      expect(t.estimated_time).toBeGreaterThan(0);
      expect(Number.isNaN(Date.parse(t.due_date))).toBe(false);
    }
    for (const t of done) expect(t.time_spent).toBeGreaterThan(0);
  });

  it("links a past session to each finished task", () => {
    const ids = week.tasks.map((_, i) => `00000000-0000-4000-8000-00000000000${i}`);
    const sessions = week.sessions(ids);
    expect(sessions).toHaveLength(2);
    for (const s of sessions) {
      expect(s.type).toBe("task");
      expect(s.date < today).toBe(true);
    }
  });

  it("answers the survey and reflects on two past days", () => {
    expect(week.survey.wake_time).toBe("07:30");
    expect(week.reflections.map((r) => r.date)).toEqual(["2026-11-11", "2026-11-12"]);
    expect(week.reflections[0].ratings).toEqual({ productivity: 4, mood: 4, energy: 3, sleep: 4 });
  });
});
