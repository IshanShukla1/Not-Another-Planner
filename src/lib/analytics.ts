import type {
  AnnualGoal,
  CalendarEvent,
  CheckInLog,
  DailyLineLog,
  Habit,
  HabitCompletion,
  LifeWheelScore,
  MoveLog,
  ReadingLog,
  SleepLog,
  StreakLog,
  StreakTracker,
  TaskItem,
  WaterLog,
} from '../types/models';
import { differenceInCalendarDays } from 'date-fns';
import { fromDateKey, getDayOfWeek, getLastNDays, getWeekDates, getYearDays, shiftDateKey } from './dates';
import type { WeekStart } from '../types/models';

export function isHabitScheduledOn(habit: Habit, dateKey: string): boolean {
  if (habit.archived) return false;
  if (!habit.recurrenceDays || habit.recurrenceDays.length === 0) return true;
  return habit.recurrenceDays.includes(getDayOfWeek(dateKey));
}

export function isRecurringTaskOnDate(task: TaskItem, dateKey: string): boolean {
  const pattern = task.recurrencePattern;
  if (!pattern || pattern === 'once') {
    return task.date === dateKey;
  }
  if (task.recurrenceAnchorDate && dateKey < task.recurrenceAnchorDate) return false;
  if (task.recurrenceEndDate && dateKey > task.recurrenceEndDate) return false;
  if (pattern === 'daily') return true;
  if (pattern === 'alternate') {
    if (!task.recurrenceAnchorDate) return true;
    const diff = differenceInCalendarDays(fromDateKey(dateKey), fromDateKey(task.recurrenceAnchorDate));
    return diff >= 0 && diff % 2 === 0;
  }
  if (pattern === 'weekly') {
    return task.recurrenceDayOfWeek === undefined || getDayOfWeek(dateKey) === task.recurrenceDayOfWeek;
  }
  return false;
}

export function getWeeklyHabitCount(
  habitId: string,
  completions: HabitCompletion[],
  weekKeys: string[]
): number {
  const weekSet = new Set(weekKeys);
  return completions.filter((c) => c.habitId === habitId && c.completed && weekSet.has(c.date)).length;
}

export function isEventOnDate(event: CalendarEvent, dateKey: string): boolean {
  if (event.endDate && event.endDate >= event.date) {
    return dateKey >= event.date && dateKey <= event.endDate;
  }
  if (event.date === dateKey) return true;
  if (event.repeatDays && event.repeatDays.length > 0) {
    return event.repeatDays.includes(getDayOfWeek(dateKey)) && dateKey >= event.date;
  }
  return false;
}

export function getHabitStreak(
  habitId: string,
  completions: HabitCompletion[],
  anchorDateKey: string
): number {
  const completedSet = new Set(
    completions.filter((c) => c.habitId === habitId && c.completed).map((c) => c.date)
  );
  let streak = 0;
  let cursor = anchorDateKey;
  // Allow streak to stay alive if today isn't checked yet but yesterday was
  if (!completedSet.has(cursor)) {
    cursor = shiftDateKey(cursor, -1);
  }
  while (completedSet.has(cursor)) {
    streak += 1;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

export function computeStreakStats(
  tracker: StreakTracker,
  logs: StreakLog[],
  todayKey: string
): {
  currentStreak: number;
  bestStreak: number;
  daysSinceStart: number;
  nextMilestone: number;
  progressPct: number;
  daysToMilestone: number;
  todayStatus: 'clean' | 'slipped' | 'pending';
} {
  const trackerLogs = logs.filter((l) => l.trackerId === tracker.id);
  const slippedDates = new Set(
    trackerLogs.filter((l) => l.status === 'slipped').map((l) => l.date)
  );
  const todayLog = trackerLogs.find((l) => l.date === todayKey);

  // Days between startDate and todayKey inclusive
  let daysSinceStart = 0;
  let cursor = tracker.startDate;
  if (cursor <= todayKey) {
    while (cursor < todayKey && daysSinceStart < 3650) {
      daysSinceStart += 1;
      cursor = shiftDateKey(cursor, 1);
    }
  }

  // Current streak: count backwards from today (if slipped today -> 0)
  let currentStreak = 0;
  if (slippedDates.has(todayKey)) {
    currentStreak = 0;
  } else {
    let d = todayKey;
    let guard = 0;
    while (d >= tracker.startDate && guard < 3650) {
      if (slippedDates.has(d)) break;
      currentStreak += 1;
      d = shiftDateKey(d, -1);
      guard += 1;
    }
  }

  // Best streak across history
  let bestStreak = Math.max(tracker.bestStreak || 0, currentStreak);
  let running = 0;
  let scan = tracker.startDate;
  let guard = 0;
  while (scan <= todayKey && guard < 3650) {
    if (slippedDates.has(scan)) {
      running = 0;
    } else {
      running += 1;
      if (running > bestStreak) bestStreak = running;
    }
    scan = shiftDateKey(scan, 1);
    guard += 1;
  }

  // Determine next milestone above currentStreak
  const tiers = [7, 14, 21, 30, 60, 90, 180, 365];
  const baseTarget = tracker.milestoneTarget || 7;
  const nextMilestone =
    currentStreak < baseTarget
      ? baseTarget
      : tiers.find((t) => t > currentStreak) ?? Math.ceil((currentStreak + 1) / 30) * 30;
  const progressPct = Math.min(100, Math.round((currentStreak / nextMilestone) * 100));
  const daysToMilestone = Math.max(0, nextMilestone - currentStreak);

  return {
    currentStreak,
    bestStreak,
    daysSinceStart: Math.max(0, daysSinceStart),
    nextMilestone,
    progressPct,
    daysToMilestone,
    todayStatus: todayLog ? todayLog.status : 'pending',
  };
}

export function getSevenNightSleepAvg(
  sleepLogs: SleepLog[],
  anchorDateKey: string
): { avg: number; days: Array<{ date: string; hours: number }> } {
  const keys = getLastNDays(anchorDateKey, 7);
  const byDate = new Map(sleepLogs.map((l) => [l.date, l.hours]));
  const days = keys.map((date) => ({ date, hours: byDate.get(date) ?? 0 }));
  const logged = days.filter((d) => d.hours > 0);
  const avg = logged.length > 0 ? logged.reduce((a, b) => a + b.hours, 0) / logged.length : 0;
  return { avg: Math.round(avg * 10) / 10, days };
}

export function computeTodayCompletionPct(params: {
  dateKey: string;
  habits: Habit[];
  habitCompletions: HabitCompletion[];
  tasks: TaskItem[];
  waterLog?: WaterLog;
  waterTarget: number;
  sleepLog?: SleepLog;
  moveLog?: MoveLog;
  moveTarget: number;
  readingLog?: ReadingLog;
  readingTarget: number;
  checkInLog?: CheckInLog;
}): { pct: number; completedUnits: number; totalUnits: number } {
  const scheduledHabits = params.habits.filter((h) => isHabitScheduledOn(h, params.dateKey));
  const doneHabits = scheduledHabits.filter((h) =>
    params.habitCompletions.some((c) => c.habitId === h.id && c.date === params.dateKey && c.completed)
  ).length;

  const todayTasks = params.tasks.filter(
    (t) => (t.bucket === 'plan' || t.bucket === 'top3') && t.date === params.dateKey
  );
  const doneTasks = todayTasks.filter((t) => t.completed).length;

  // Include soft daily signals (water, sleep, move, reading, check-in) so checking ANY widget updates % smoothly
  let completedUnits = doneHabits + doneTasks;
  let totalUnits = scheduledHabits.length + todayTasks.length;

  // Water contributes up to 1 unit only once user configures a target (> 0)
  if (params.waterTarget > 0) {
    totalUnits += 1;
    completedUnits += Math.min(1, (params.waterLog?.glasses ?? 0) / params.waterTarget);
  }

  // Sleep contributes 1 unit when logged
  totalUnits += 1;
  completedUnits += params.sleepLog && params.sleepLog.hours > 0 ? 1 : 0;

  // Move contributes proportionally
  totalUnits += 1;
  completedUnits += Math.min(1, (params.moveLog?.minutes ?? 0) / Math.max(1, params.moveTarget));

  // Reading contributes proportionally
  totalUnits += 1;
  completedUnits += Math.min(1, (params.readingLog?.pages ?? 0) / Math.max(1, params.readingTarget));

  // Check-in contributes 1 unit when mood or energy logged
  totalUnits += 1;
  completedUnits += params.checkInLog && (params.checkInLog.mood || params.checkInLog.energy) ? 1 : 0;

  const pct = totalUnits > 0 ? Math.round((completedUnits / totalUnits) * 100) : 0;
  return {
    pct: Math.max(0, Math.min(100, pct)),
    completedUnits: Math.round(completedUnits * 10) / 10,
    totalUnits,
  };
}

export interface DayActivitySummary {
  date: string;
  habitsDone: number;
  habitsTotal: number;
  tasksDone: number;
  waterGlasses: number;
  sleepHours: number;
  moveMinutes: number;
  readingPages: number;
  hasJournal: boolean;
  hasCheckIn: boolean;
  score: number; // raw points
  level: 0 | 1 | 2 | 3 | 4; // heatmap intensity
}

export function buildYearActivityMap(params: {
  year: number;
  habits: Habit[];
  habitCompletions: HabitCompletion[];
  tasks: TaskItem[];
  waterLogs: WaterLog[];
  sleepLogs: SleepLog[];
  moveLogs: MoveLog[];
  readingLogs: ReadingLog[];
  dailyLines: DailyLineLog[];
  checkIns: CheckInLog[];
}): { days: DayActivitySummary[]; loggedDaysCount: number } {
  const keys = getYearDays(params.year);
  const compByDate = new Map<string, number>();
  for (const c of params.habitCompletions) {
    if (c.completed) compByDate.set(c.date, (compByDate.get(c.date) ?? 0) + 1);
  }
  const tasksByDate = new Map<string, number>();
  for (const t of params.tasks) {
    if (t.completed && t.date) tasksByDate.set(t.date, (tasksByDate.get(t.date) ?? 0) + 1);
  }
  const waterByDate = new Map(params.waterLogs.map((w) => [w.date, w.glasses]));
  const sleepByDate = new Map(params.sleepLogs.map((s) => [s.date, s.hours]));
  const moveByDate = new Map(params.moveLogs.map((m) => [m.date, m.minutes]));
  const readByDate = new Map(params.readingLogs.map((r) => [r.date, r.pages]));
  const linesByDate = new Map(params.dailyLines.map((l) => [l.date, l.text.trim().length > 0]));
  const checkInByDate = new Map(
    params.checkIns.map((c) => [c.date, Boolean(c.mood || c.energy)])
  );

  let loggedDaysCount = 0;
  const days: DayActivitySummary[] = keys.map((date) => {
    const habitsDone = compByDate.get(date) ?? 0;
    const habitsTotal = params.habits.filter((h) => isHabitScheduledOn(h, date)).length;
    const tasksDone = tasksByDate.get(date) ?? 0;
    const waterGlasses = waterByDate.get(date) ?? 0;
    const sleepHours = sleepByDate.get(date) ?? 0;
    const moveMinutes = moveByDate.get(date) ?? 0;
    const readingPages = readByDate.get(date) ?? 0;
    const hasJournal = linesByDate.get(date) ?? false;
    const hasCheckIn = checkInByDate.get(date) ?? false;

    const score =
      habitsDone * 2 +
      tasksDone * 2 +
      (waterGlasses >= 6 ? 2 : waterGlasses > 0 ? 1 : 0) +
      (sleepHours >= 7 ? 2 : sleepHours > 0 ? 1 : 0) +
      (moveMinutes >= 30 ? 2 : moveMinutes > 0 ? 1 : 0) +
      (readingPages > 0 ? 1 : 0) +
      (hasJournal ? 1 : 0) +
      (hasCheckIn ? 1 : 0);

    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (score >= 10) level = 4;
    else if (score >= 7) level = 3;
    else if (score >= 4) level = 2;
    else if (score >= 1) level = 1;

    if (score > 0) loggedDaysCount += 1;

    return {
      date,
      habitsDone,
      habitsTotal,
      tasksDone,
      waterGlasses,
      sleepHours,
      moveMinutes,
      readingPages,
      hasJournal,
      hasCheckIn,
      score,
      level,
    };
  });

  return { days, loggedDaysCount };
}

export function computeWeekStats(params: {
  anchorDateKey: string;
  weekStart: WeekStart;
  habits: Habit[];
  habitCompletions: HabitCompletion[];
  tasks: TaskItem[];
  events: CalendarEvent[];
  moveLogs: MoveLog[];
  sleepLogs: SleepLog[];
}) {
  const weekKeys = getWeekDates(params.anchorDateKey, params.weekStart);
  const weekSet = new Set(weekKeys);

  let habitsPossible = 0;
  let habitsDone = 0;
  for (const dk of weekKeys) {
    for (const h of params.habits) {
      if (isHabitScheduledOn(h, dk)) {
        habitsPossible += 1;
        if (
          params.habitCompletions.some(
            (c) => c.habitId === h.id && c.date === dk && c.completed
          )
        ) {
          habitsDone += 1;
        }
      }
    }
  }

  const weekTasks = params.tasks.filter((t) => t.date && weekSet.has(t.date));
  const tasksDone = weekTasks.filter((t) => t.completed).length;

  let eventsCount = 0;
  let focusMinutes = 0;
  for (const dk of weekKeys) {
    for (const ev of params.events) {
      if (isEventOnDate(ev, dk)) {
        eventsCount += 1;
        if (ev.category === 'focus' || /deep work|focus|study/i.test(ev.title)) {
          focusMinutes += ev.durationMinutes;
        }
      }
    }
  }

  const moveMinutes = params.moveLogs
    .filter((m) => weekSet.has(m.date))
    .reduce((acc, m) => acc + m.minutes, 0);

  const weekSleeps = params.sleepLogs.filter((s) => weekSet.has(s.date) && s.hours > 0);
  const avgSleep =
    weekSleeps.length > 0
      ? Math.round((weekSleeps.reduce((a, b) => a + b.hours, 0) / weekSleeps.length) * 10) / 10
      : 0;

  const totalPossible = habitsPossible + weekTasks.length;
  const completionRate =
    totalPossible > 0 ? Math.round(((habitsDone + tasksDone) / totalPossible) * 100) : 0;

  return {
    weekKeys,
    habitsDone,
    habitsPossible,
    tasksDone,
    tasksTotal: weekTasks.length,
    eventsCount,
    focusHours: Math.round((focusMinutes / 60) * 10) / 10,
    moveMinutes,
    avgSleep,
    completionRate,
  };
}

export function getLifeWheelSummary(scores: LifeWheelScore[]): {
  average: number;
  ratedCount: number;
  lowest: LifeWheelScore | null;
  highest: LifeWheelScore | null;
} {
  const rated = scores.filter((s) => s.score > 0);
  if (rated.length === 0) return { average: 0, ratedCount: 0, lowest: null, highest: null };
  const sorted = [...rated].sort((a, b) => a.score - b.score);
  const average = Math.round((rated.reduce((a, b) => a + b.score, 0) / rated.length) * 10) / 10;
  return {
    average,
    ratedCount: rated.length,
    lowest: sorted[0],
    highest: sorted[sorted.length - 1],
  };
}

export function computeGoalProgress(goal: AnnualGoal): number {
  if (goal.completed) return 100;
  if (goal.milestones.length > 0) {
    const done = goal.milestones.filter((m) => m.completed).length;
    return Math.round((done / goal.milestones.length) * 100);
  }
  return Math.max(0, Math.min(100, Math.round(goal.progress)));
}

/**
 * UX-01: Hide legacy mirrored "Scheduled" TaskItems when an identical CalendarEvent
 * already exists for that day, without mutating or deleting historical records.
 */
export function filterLegacyMirroredTasks(
  tasks: TaskItem[],
  events: Array<{ title: string }>
): TaskItem[] {
  const eventTitleSet = new Set(events.map((ev) => ev.title.trim().toLowerCase()));
  return tasks.filter(
    (t) =>
      !(
        t.category === 'Scheduled' &&
        t.time &&
        eventTitleSet.has(t.title.trim().toLowerCase())
      )
  );
}
