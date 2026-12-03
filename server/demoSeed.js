// #17 A realistic week for a demo account: classes, a part-time job, meals, the gym, a few tasks with estimates
// and due dates (two already done), two past reflections, and the survey answered. Used by
// scripts/seed-demo.js; kept apart so it can be tested without a database.
//
// Everything is relative to `today` (YYYY-MM-DD, the machine's local date) so the week is always the current
// one: Monday to Sunday around today. Rows go through the same validation as the API.
import { validateRatings, validateSleepTimes, validateSurvey, validateTimeBlock } from "./validation.js";

export function addDays(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Monday of today's week.
export function mondayOf(date) {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDays(date, day === 0 ? -6 : 1 - day);
}

// A local date and time as the ISO instant the browser would send for a due date.
const localInstant = (date, time) => new Date(`${date}T${time}:00`).toISOString();

export const DEMO_SURVEY = {
  commitments: { classes: 12, work: 10 },
  focus_time: "afternoon",
  work_session: "45",
  non_negotiables: ["sleep", "meals", "exercise"],
  deadline_style: "steady",
  calendar_style: "calendar2",
  sleep_hours: 8,
  wake_time: "07:30",
};

// Fixed blocks by weekday (0 = Monday).
const WEEKLY = [
  // Classes
  { days: [0, 2, 4], activity: "Intro to Psychology", start: "09:30", end: "10:45", type: "class", location: "campus" },
  { days: [1, 3], activity: "Data Structures", start: "11:00", end: "12:15", type: "class", location: "campus" },
  { days: [0, 2], activity: "Calculus II", start: "14:00", end: "15:15", type: "class", location: "campus" },
  { days: [3], activity: "Data Structures lab", start: "14:00", end: "15:50", type: "class", location: "campus" },
  // Work
  { days: [1, 3], activity: "Library desk shift", start: "16:00", end: "20:00", type: "work", location: "work" },
  { days: [5], activity: "Library desk shift", start: "10:00", end: "14:00", type: "work", location: "work" },
  // Meals and the rest
  { days: [0, 1, 2, 3, 4], activity: "Lunch", start: "12:30", end: "13:15", type: "meal", location: null },
  {
    days: [0, 1, 2, 3, 4, 5, 6],
    activity: "Dinner",
    start: "18:30",
    end: "19:15",
    type: "meal",
    location: null,
    skip: [1, 3],
  },
  { days: [0, 2, 4], activity: "Gym", start: "17:00", end: "18:00", type: "personal", location: "gym" },
  { days: [6], activity: "Call home", start: "11:00", end: "12:00", type: "personal", location: null },
];

// Tasks, due a number of days from today at a local time. Two are finished (time_spent, completed_at).
const TASKS = [
  { title: "Psych reading: chapter 7", type: "homework", priority: "medium", due: [2, "09:30"], estimate: 60 },
  { title: "Calculus problem set 9", type: "homework", priority: "high", due: [3, "23:59"], estimate: 120 },
  { title: "Data Structures midterm", type: "exam", priority: "high", due: [6, "11:00"], estimate: 240 },
  {
    title: "Linked list project",
    type: "project",
    priority: "medium",
    due: [10, "23:59"],
    estimate: 300,
    description: "Implement and test a doubly linked list.",
  },
  { title: "Email advisor about spring classes", type: "work", priority: "low", due: [4, "17:00"], estimate: 15 },
  {
    title: "Calculus problem set 8",
    type: "homework",
    priority: "high",
    due: [-3, "23:59"],
    estimate: 120,
    done: { spent: 135, daysAgo: 4 },
  },
  {
    title: "Psych reading: chapter 6",
    type: "homework",
    priority: "medium",
    due: [-2, "09:30"],
    estimate: 60,
    done: { spent: 50, daysAgo: 3 },
  },
];

// Two past evenings, with sleep times.
const REFLECTIONS = [
  { daysAgo: 2, ratings: { productivity: 4, mood: 4, energy: 3, sleep: 4 }, bed_time: "23:30", wake_time: "07:30" },
  { daysAgo: 1, ratings: { productivity: 3, mood: 4, energy: 3, sleep: 3 }, bed_time: "00:15", wake_time: "07:45" },
];

function check(result, what) {
  if (result.error) throw new Error(`Demo ${what} is invalid: ${result.error}`);
  return result;
}

// { survey, tasks, blocks, reflections, sessions }. `sessions(taskIds)` returns the finished tasks' past study
// blocks once the tasks have ids (in TASKS order).
export function demoWeek(today) {
  const monday = mondayOf(today);
  const { survey } = check(validateSurvey(DEMO_SURVEY), "survey");

  const blocks = [];
  for (const b of WEEKLY) {
    for (const day of b.days) {
      if (b.skip?.includes(day)) continue;
      blocks.push(
        check(
          validateTimeBlock({
            activity: b.activity,
            date: addDays(monday, day),
            start_time: b.start,
            end_time: b.end,
            type: b.type,
            location: b.location,
          }),
          "block",
        ).block,
      );
    }
  }

  const now = new Date();
  const tasks = TASKS.map((t) => ({
    title: t.title,
    description: t.description ?? null,
    type: t.type,
    priority: t.priority,
    due_date: localInstant(addDays(today, t.due[0]), t.due[1]),
    estimated_time: t.estimate,
    completed: Boolean(t.done),
    time_spent: t.done?.spent ?? 0,
    completed_at: t.done ? new Date(now.getTime() - t.done.daysAgo * 86_400_000).toISOString() : null,
  }));

  const sessions = (taskIds) =>
    TASKS.flatMap((t, i) =>
      t.done
        ? [
            check(
              validateTimeBlock({
                activity: t.title,
                date: addDays(today, -t.done.daysAgo),
                start_time: "15:30",
                end_time: "16:45",
                type: "task",
                task_id: taskIds[i],
              }),
              "session",
            ).block,
          ]
        : [],
    );

  const reflections = REFLECTIONS.map((r) => ({
    date: addDays(today, -r.daysAgo),
    ratings: check(validateRatings(r.ratings), "reflection").ratings,
    ...check(validateSleepTimes(r), "sleep times").times,
  }));

  return { survey, tasks, blocks, reflections, sessions };
}
