// Request validation, kept apart from the routes so it can be unit-tested without a server or database.

// Keys must match src/app/lib/survey.ts.
export const SURVEY_OPTIONS = {
  commitments: ["classes", "work", "commute", "standing"],
  focus_time: ["early_morning", "morning", "afternoon", "evening", "late_night"],
  work_session: ["25", "45", "90", "120_plus"],
  non_negotiables: ["sleep", "meals", "exercise", "friends", "family", "day_off", "hobby"],
  deadline_style: ["steady", "day_before", "night_before", "depends"],
  calendar_style: ["calendar1", "calendar2", "calendar3", "calendar4"],
};

// Sleep a night, in half hours, and the usual wake-up time. The scheduler keeps study out of the sleep
// window and its buffers (ml/prefs/hard.py), which also clamps them to a sane band. Match survey.ts.
export const SLEEP_HOURS = { min: 6, max: 10 };
export const WAKE_TIME = { earliest: "04:00", latest: "12:00" };

// Returns { survey } with only known fields, or { error } describing the first problem.
export function validateSurvey(input) {
  if (!input || typeof input !== "object") return { error: "Survey answers are required" };

  const commitments = {};
  for (const [key, hours] of Object.entries(input.commitments ?? {})) {
    if (!SURVEY_OPTIONS.commitments.includes(key)) return { error: `Unknown commitment: ${key}` };
    if (typeof hours !== "number" || !(hours > 0) || hours > 168) {
      return { error: "Commitment hours must be between 0 and 168 per week" };
    }
    commitments[key] = hours;
  }
  if (Object.keys(commitments).length === 0) return { error: "Pick at least one weekly commitment" };

  for (const field of ["focus_time", "work_session", "deadline_style", "calendar_style"]) {
    if (!SURVEY_OPTIONS[field].includes(input[field])) return { error: `Invalid answer for ${field}` };
  }

  const nonNegotiables = input.non_negotiables;
  if (!Array.isArray(nonNegotiables) || nonNegotiables.length === 0) {
    return { error: "Pick at least one thing that has to stay in your week" };
  }
  if (!nonNegotiables.every((item) => SURVEY_OPTIONS.non_negotiables.includes(item))) {
    return { error: "Invalid answer for non_negotiables" };
  }

  const sleepHours = input.sleep_hours;
  if (
    typeof sleepHours !== "number" ||
    sleepHours < SLEEP_HOURS.min ||
    sleepHours > SLEEP_HOURS.max ||
    (sleepHours * 2) % 1 !== 0
  ) {
    return { error: "Sleep must be between 6 and 10 hours, in half hours" };
  }
  // Stored as HH:MM: the scheduler reads it that way.
  const wakeTime = typeof input.wake_time === "string" ? input.wake_time.slice(0, 5) : "";
  if (!TIME_PATTERN.test(wakeTime) || wakeTime < WAKE_TIME.earliest || wakeTime > WAKE_TIME.latest) {
    return { error: "Wake-up time must be between 4:00 AM and noon" };
  }

  return {
    survey: {
      commitments,
      focus_time: input.focus_time,
      work_session: input.work_session,
      non_negotiables: [...new Set(nonNegotiables)],
      deadline_style: input.deadline_style,
      calendar_style: input.calendar_style,
      sleep_hours: sleepHours,
      wake_time: wakeTime,
    },
  };
}

export const TIME_BLOCK_TYPES = ["class", "study", "break", "personal", "commute", "meal", "work", "task"];
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value) {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export function isValidDate(value) {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

// "09:30" and "09:30:00" both become "09:30:00" so times compare correctly as strings.
export function normalizeTime(value) {
  return value.length === 5 ? `${value}:00` : value;
}

export const BUILT_IN_PLACES = ["home", "campus", "work", "gym"];
const MAX_PLACE_LENGTH = 40;

// Places are compared and stored lowercase ("Campus" and "campus" are the same place).
function normalizePlace(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

// Returns { block } with only known fields, or { error } describing the first problem.
export function validateTimeBlock(input) {
  const activity = typeof input.activity === "string" ? input.activity.trim() : "";
  if (!activity) return { error: "Activity is required" };
  if (!isValidDate(input.date)) return { error: "Date must be a valid YYYY-MM-DD date" };
  if (typeof input.start_time !== "string" || !TIME_PATTERN.test(input.start_time)) {
    return { error: "Start time must be HH:MM" };
  }
  if (typeof input.end_time !== "string" || !TIME_PATTERN.test(input.end_time)) {
    return { error: "End time must be HH:MM" };
  }
  const start_time = normalizeTime(input.start_time);
  const end_time = normalizeTime(input.end_time);
  if (end_time <= start_time) return { error: "End time must be after start time" };
  if (!TIME_BLOCK_TYPES.includes(input.type)) return { error: "Invalid block type" };
  // Task blocks point at their task; any other type drops a leftover task_id (e.g. after changing the type).
  if (input.type === "task" && !isUuid(input.task_id)) return { error: "Pick a task for this block" };
  const task_id = input.type === "task" ? input.task_id : null;
  const location = input.location == null ? "" : normalizePlace(input.location);
  if (typeof input.location === "number" || location.length > MAX_PLACE_LENGTH) {
    return { error: "Location must be a short place name" };
  }
  return {
    block: {
      activity,
      date: input.date,
      start_time,
      end_time,
      type: input.type,
      task_id,
      location: location || null,
    },
  };
}

const MAX_SERIES_DAYS = 366;

function daysBetween(start, end) {
  return (Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000;
}

// A repeating block: weekly rules choose weekdays, while monthly rules choose a calendar date or ordinal weekday.
// Returns { series } or { error }.
export function validateSeries(input) {
  if (!input || typeof input !== "object") return { error: "Repeat details are required" };
  if (input.type === "task") return { error: "Task blocks can't repeat" };
  if (!isValidDate(input.start_date)) return { error: "Start date must be a valid YYYY-MM-DD date" };
  if (!isValidDate(input.end_date)) return { error: "End date must be a valid YYYY-MM-DD date" };
  if (input.end_date < input.start_date) return { error: "The repeat has to end on or after the day it starts" };
  if (daysBetween(input.start_date, input.end_date) > MAX_SERIES_DAYS)
    return { error: "A repeat can last up to a year" };
  const { block, error } = validateTimeBlock({
    ...input,
    date: input.start_date,
  });
  if (error) return { error };
  const recurrence_type = input.recurrence_type ?? "weekly";
  if (!["weekly", "monthly_date", "monthly_weekday"].includes(recurrence_type))
    return { error: "Pick a valid repeat pattern" };
  const days = input.days_of_week;
  const interval = input.interval_weeks ?? 1;
  if (recurrence_type === "weekly") {
    if (!Array.isArray(days) || days.length === 0 || !days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)) {
      return { error: "Pick at least one day of the week" };
    }
    if (interval !== 1 && interval !== 2) return { error: "Repeat every week or every other week" };
  }
  if (
    recurrence_type === "monthly_date" &&
    (!Number.isInteger(input.day_of_month) || input.day_of_month < 1 || input.day_of_month > 31)
  ) {
    return { error: "Pick a day of the month" };
  }
  if (
    recurrence_type === "monthly_weekday" &&
    (!Number.isInteger(input.week_of_month) ||
      input.week_of_month < 1 ||
      input.week_of_month > 5 ||
      !Number.isInteger(input.weekday) ||
      input.weekday < 0 ||
      input.weekday > 6)
  ) {
    return { error: "Pick which weekday of the month" };
  }
  const { date, task_id, ...fields } = block;
  return {
    series: {
      ...fields,
      days_of_week: recurrence_type === "weekly" ? [...new Set(days)].sort((a, b) => a - b) : [],
      interval_weeks: recurrence_type === "weekly" ? interval : 1,
      recurrence_type,
      day_of_month: recurrence_type === "monthly_date" ? input.day_of_month : null,
      week_of_month: recurrence_type === "monthly_weekday" ? input.week_of_month : null,
      weekday: recurrence_type === "monthly_weekday" ? input.weekday : null,
      start_date: input.start_date,
      end_date: input.end_date,
    },
  };
}

// Pair keys put the two place names in sorted order, so campus|work and work|campus are the same trip.
export function pairKey(a, b) {
  return [a, b].sort().join("|");
}

// The user's own places and minutes between pairs of places. Returns { travel } or { error }.
export function validateTravel(input) {
  if (!input || typeof input !== "object") return { error: "Travel times are required" };
  const places = [];
  for (const raw of input.places ?? []) {
    const place = normalizePlace(raw);
    if (!place || place.length > MAX_PLACE_LENGTH || place.includes("|"))
      return { error: "Place names must be short, without |" };
    if (!BUILT_IN_PLACES.includes(place) && !places.includes(place)) places.push(place);
  }
  if (places.length > 12) return { error: "Add up to 12 of your own places" };
  const known = [...BUILT_IN_PLACES, ...places];
  const minutes = {};
  for (const [key, value] of Object.entries(input.minutes ?? {})) {
    const [a, b, extra] = key.split("|");
    if (extra !== undefined || !known.includes(a) || !known.includes(b) || a === b)
      return { error: `Unknown trip: ${key}` };
    if (!Number.isInteger(value) || value < 1 || value > 240) return { error: "Travel times must be 1 to 240 minutes" };
    minutes[pairKey(a, b)] = value;
  }
  return { travel: { places, minutes } };
}

// Appearance settings. Must match the checks in the appearance migration and ACCENTS in src/app/theme.ts.
export const THEME_MODES = ["light", "dark", "system"];
export const ACCENTS = ["violet", "blue", "teal", "green", "rose", "orange"];

// Either or both of theme_mode and accent. Returns { appearance } or { error }.
export function validateAppearance(input) {
  if (!input || typeof input !== "object") return { error: "Appearance settings are required" };
  const appearance = {};
  if (input.theme_mode !== undefined) {
    if (!THEME_MODES.includes(input.theme_mode)) return { error: "Theme must be light, dark or system" };
    appearance.theme_mode = input.theme_mode;
  }
  if (input.accent !== undefined) {
    if (!ACCENTS.includes(input.accent)) return { error: `Accent must be one of ${ACCENTS.join(", ")}` };
    appearance.accent = input.accent;
  }
  if (Object.keys(appearance).length === 0) return { error: "Nothing to change" };
  return { appearance };
}

// A profile picture: a small image the browser already shrank, as a data URL, or null to remove it.
// Under express.json's 100 KB body limit, which turns anything bigger away first.
export const MAX_AVATAR_LENGTH = 90_000;
export function validateAvatar(value) {
  if (value === null) return { avatar: null };
  if (typeof value !== "string" || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value)) {
    return { error: "The picture must be a JPEG, PNG or WebP image" };
  }
  if (value.length > MAX_AVATAR_LENGTH) return { error: "That picture is too large. Try a smaller one." };
  return { avatar: value };
}

export const TASK_TYPES = ["homework", "exam", "project", "work", "study"];
export const TASK_PRIORITIES = ["high", "medium", "low"];

// Returns { task } with the validated fields, or { error } describing the first problem.
// With partial: true (PATCH), only fields present in input are checked.
export function validateTask(input, { partial = false } = {}) {
  if (!input || typeof input !== "object") return { error: "Task details are required" };
  const task = {};

  if (!partial || input.type !== undefined) {
    if (!TASK_TYPES.includes(input.type)) return { error: "Invalid task type" };
    task.type = input.type;
  }

  if (!partial || input.priority !== undefined) {
    if (!TASK_PRIORITIES.includes(input.priority)) return { error: "Invalid task priority" };
    task.priority = input.priority;
  }

  if (input.estimated_time !== undefined) {
    if (input.estimated_time !== null && (!Number.isInteger(input.estimated_time) || input.estimated_time <= 0)) {
      return { error: "Estimated time must be a whole number of minutes greater than 0" };
    }
    task.estimated_time = input.estimated_time;
  }

  if (input.due_date !== undefined) {
    if (
      input.due_date !== null &&
      input.due_date !== "" &&
      (typeof input.due_date !== "string" || Number.isNaN(Date.parse(input.due_date)))
    ) {
      return { error: "Due date must be a valid date" };
    }
    task.due_date = input.due_date === "" ? null : input.due_date;
  }

  return { task };
}

// Minutes a finished task actually took: a whole number from 0 up to a week.
export function isValidTimeSpent(value) {
  return Number.isInteger(value) && value >= 0 && value <= 7 * 24 * 60;
}

export const REFLECTION_KEYS = ["productivity", "mood", "energy", "sleep"];

// Optional bed time (the night before) and wake-up time on a reflection, as HH:MM or null. Blank clears one.
export function validateSleepTimes(input) {
  const times = {};
  for (const [key, label] of [
    ["bed_time", "Bed time"],
    ["wake_time", "Wake-up time"],
  ]) {
    const value = input?.[key];
    if (value === undefined || value === null || value === "") {
      times[key] = null;
    } else if (typeof value === "string" && TIME_PATTERN.test(value)) {
      times[key] = value.slice(0, 5);
    } else {
      return { error: `${label} must be HH:MM` };
    }
  }
  return { times };
}

// Returns { ratings } with exactly the four known keys, or { error } for the first one that isn't rated 1-5.
export function validateRatings(input) {
  if (!input || typeof input !== "object") return { error: "Ratings are required" };
  const ratings = {};
  for (const key of REFLECTION_KEYS) {
    const value = input[key];
    if (!Number.isInteger(value) || value < 1 || value > 5) return { error: `Rate ${key} from 1 to 5` };
    ratings[key] = value;
  }
  return { ratings };
}
