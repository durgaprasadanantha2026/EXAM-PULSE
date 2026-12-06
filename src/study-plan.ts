import type { SubjectTone } from "../theme";

// The date and load maths behind the planner. Pure functions only: the form,
// the subject cards and the stored subjects all read from here, so the numbers
// on screen always agree with the numbers that were accepted.

export const DAY_MS = 86_400_000;

// A first-pass module is considered comfortable at 45 minutes. The card's bar
// compares the planned minutes per module against this, and the status tag is
// derived from the same figure.
export const TARGET_MINUTES_PER_MODULE = 45;
export const TIGHT_MINUTES_PER_MODULE = 25;

// Revision passes reserve this share of the run-up for the final review: one
// pass keeps the last 20% of the days, two keep 40%, three keep 60%.
export const REVISION_SHARE_PER_PASS = 0.2;

const MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

export type StudyInput = {
  /** Exam day as YYYY-MM-DD. */
  examDate: string;
  /** Modules or chapters left to cover. */
  modules: number;
  /** Minutes the student can give this subject every day. */
  dailyMinutes: number;
  /** Full revision passes over every module, 0–3. */
  revisionPasses: number;
};

export type Subject = StudyInput & {
  id: string;
  name: string;
  tone: SubjectTone;
};

export type SubjectDraft = Omit<Subject, "id">;

export type PlanStatus = "fits" | "tight" | "late" | "overdue" | "unplanned";

export type StudyPlan = {
  status: PlanStatus;
  /** Calendar days from today to the exam, 0 on exam day. */
  daysToExam: number;
  /** Days left for the first pass after the revision window is reserved. */
  learningDays: number;
  /** Days reserved for revision, at the end of the run-up. */
  revisionDays: number;
  /** First day of the revision window (YYYY-MM-DD), empty when none. */
  revisionStart: string;
  /** Last day before the exam (YYYY-MM-DD), empty when there is no run-up. */
  revisionEnd: string;
  /** Last day of the first pass (YYYY-MM-DD), empty when there is no run-up. */
  firstPassEnd: string;
  minutesPerModule: number;
  modulesPerDay: number;
  revisionMinutesPerModule: number;
  /** minutesPerModule / TARGET_MINUTES_PER_MODULE, uncapped. */
  loadRatio: number;
};

const EMPTY_PLAN: StudyPlan = {
  status: "unplanned",
  daysToExam: 0,
  learningDays: 0,
  revisionDays: 0,
  revisionStart: "",
  revisionEnd: "",
  firstPassEnd: "",
  minutesPerModule: 0,
  modulesPerDay: 0,
  revisionMinutesPerModule: 0,
  loadRatio: 0,
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function toISODate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function fromISODate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function todayISO(now = new Date()) {
  return toISODate(startOfDay(now));
}

export function addDays(iso: string, days: number) {
  const date = fromISODate(iso);
  if (!date) return iso;
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function daysUntil(iso: string, now = new Date()) {
  const target = fromISODate(iso);
  if (!target) return null;
  return Math.round((target.getTime() - startOfDay(now).getTime()) / DAY_MS);
}

/** Accepts YYYY-MM-DD as well as DD/MM/YYYY and DD-MM-YYYY. */
export function parseDateInput(text: string): string | null {
  const clean = text.trim();
  const iso = fromISODate(clean);
  if (iso) return toISODate(iso);
  const match = /^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/.exec(clean);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return toISODate(date);
}

export function formatDateInput(iso: string) {
  const date = fromISODate(iso);
  if (!date) return "";
  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;
}

export function formatDate(iso: string) {
  const date = fromISODate(iso);
  if (!date) return "—";
  return `${String(date.getDate()).padStart(2, "0")} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatShortDate(iso: string) {
  const date = fromISODate(iso);
  if (!date) return "—";
  return `${String(date.getDate()).padStart(2, "0")} ${MONTHS[date.getMonth()]}`;
}

export function formatShortRange(startISO: string, endISO: string) {
  const start = fromISODate(startISO);
  const end = fromISODate(endISO);
  if (!start || !end) return "—";
  const sameMonth =
    start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();
  if (startISO === endISO) return formatShortDate(startISO);
  if (sameMonth) {
    return `${String(start.getDate()).padStart(2, "0")}–${formatShortDate(endISO)}`;
  }
  return `${formatShortDate(startISO)} – ${formatShortDate(endISO)}`;
}

export function formatHours(minutes: number) {
  const hours = minutes / 60;
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)} H`;
}

/**
 * Turns the four answers the student gives into a plan: how many days go to the
 * first pass, how many to revision, how long each module gets, and whether that
 * fits the daily time they offered.
 */
export function buildStudyPlan(
  input: StudyInput,
  now = new Date(),
): StudyPlan {
  const days = daysUntil(input.examDate, now);
  if (days === null) return EMPTY_PLAN;
  if (days < 1) {
    return { ...EMPTY_PLAN, status: "overdue", daysToExam: days };
  }

  const modules = clamp(Math.round(input.modules) || 0, 1, 999);
  const dailyMinutes = clamp(Math.round(input.dailyMinutes) || 0, 1, 1440);
  const passes = clamp(Math.round(input.revisionPasses) || 0, 0, 3);

  const revisionDays =
    passes === 0
      ? 0
      : Math.min(days - 1, Math.max(1, Math.round(days * REVISION_SHARE_PER_PASS * passes)));
  const learningDays = days - revisionDays;

  const minutesPerModule = Math.max(
    1,
    Math.floor((learningDays * dailyMinutes) / modules),
  );
  const modulesPerDay = modules / learningDays;
  const revisionMinutesPerModule =
    revisionDays > 0
      ? Math.floor((revisionDays * dailyMinutes) / (modules * passes))
      : 0;

  const status: PlanStatus =
    minutesPerModule >= TARGET_MINUTES_PER_MODULE
      ? "fits"
      : minutesPerModule >= TIGHT_MINUTES_PER_MODULE
        ? "tight"
        : "late";

  return {
    status,
    daysToExam: days,
    learningDays,
    revisionDays,
    revisionStart: revisionDays > 0 ? addDays(input.examDate, -revisionDays) : "",
    revisionEnd: addDays(input.examDate, -1),
    firstPassEnd: addDays(todayISO(now), learningDays - 1),
    minutesPerModule,
    modulesPerDay,
    revisionMinutesPerModule,
    loadRatio: minutesPerModule / TARGET_MINUTES_PER_MODULE,
  };
}

export const PLAN_STATUS_COPY: Record<PlanStatus, string> = {
  fits: "ON TRACK",
  tight: "TIGHT",
  late: "BEHIND",
  overdue: "OVERDUE",
  unplanned: "NO DATE",
};

/** One line of advice for the plan, shown in the planner and under the bars. */
export function planAdvice(plan: StudyPlan) {
  switch (plan.status) {
    case "fits":
      return `${plan.minutesPerModule} minutes per module clears a 45-minute benchmark.`;
    case "tight":
      return "Below the 45-minute benchmark: raise the daily time or cut modules.";
    case "late":
      return "Too little time per module. Cut modules or move the exam pressure.";
    case "overdue":
      return "That exam date has already passed. Pick a future date.";
    case "unplanned":
      return "Set an exam date to build the plan.";
  }
}
