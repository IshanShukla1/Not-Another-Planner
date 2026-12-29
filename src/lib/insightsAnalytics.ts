import type {
  ActivityLog,
  BuiltInSectionId,
  CheckInLog,
  CustomSection,
  CustomTrackerDef,
  InsightItem,
  MoveLog,
  ReadingLog,
  SectionPref,
  SleepLog,
  WaterLog,
} from '../types/models';
import { format, parseISO } from 'date-fns';
import { getLastNDays } from './dates';

export type InsightsRange = '7d' | '30d' | 'all';

// Source-of-truth ordinal scales matching CheckInCard.tsx
export const MOOD_LABELS: Record<number, string> = {
  1: 'Rough',
  2: 'Low',
  3: 'Okay',
  4: 'Good',
  5: 'Great',
};

export const ENERGY_LABELS: Record<number, string> = {
  1: 'Empty',
  2: 'Low',
  3: 'Okay',
  4: 'Good',
  5: 'Full',
};

export interface BuiltInSectionMeta {
  id: BuiltInSectionId;
  label: string;
  shortLabel: string;
  description: string;
  accentHint: string;
}

export const BUILT_IN_SECTIONS: BuiltInSectionMeta[] = [
  {
    id: 'reading',
    label: 'Reading Room',
    shortLabel: 'Reading',
    description: 'Manage books, essays, research papers, reading history, and reflections.',
    accentHint: 'Library & logs',
  },
  {
    id: 'academics',
    label: 'Academics',
    shortLabel: 'Academics',
    description: 'Subjects, topics, assignments, study sessions, resources, and subject trends.',
    accentHint: 'Student workspace',
  },
  {
    id: 'work',
    label: 'Work',
    shortLabel: 'Work',
    description: 'Projects, deliverables, milestones, focused work sessions, and progress history.',
    accentHint: 'Professional workspace',
  },
  {
    id: 'fitness',
    label: 'Fitness & Wellbeing',
    shortLabel: 'Fitness',
    description: 'Unified history for water, sleep, exercise, mood, and energy logged on Today.',
    accentHint: 'Synced with Today',
  },
  {
    id: 'learning',
    label: 'Learning & Skills',
    shortLabel: 'Learning',
    description: 'Personal skills, flexible stages, practice sessions, resources, and milestones.',
    accentHint: 'Skill development',
  },
];

export const CUSTOM_ICON_KEYS = [
  'camera',
  'code',
  'music',
  'palette',
  'compass',
  'sparkles',
  'star',
  'heart',
  'book',
  'pen',
  'dumbbell',
  'globe',
  'layers',
  'target',
] as const;

export type CustomIconKey = (typeof CUSTOM_ICON_KEYS)[number];

export interface TrackerTemplate {
  type: CustomTrackerDef['type'];
  label: string;
  description: string;
  defaultUnit?: string;
}

export const TRACKER_TEMPLATES: TrackerTemplate[] = [
  {
    type: 'session',
    label: 'Session log',
    description: 'Dated activity session with optional duration and reflection.',
    defaultUnit: 'min',
  },
  {
    type: 'duration',
    label: 'Duration',
    description: 'Track focused time spent in minutes.',
    defaultUnit: 'min',
  },
  {
    type: 'count',
    label: 'Quantity / count',
    description: 'Record counts like photos edited, sketches, or reps.',
    defaultUnit: 'items',
  },
  {
    type: 'completion',
    label: 'Completion',
    description: 'Simple done / completed milestone check-ins.',
  },
  {
    type: 'rating',
    label: 'Rating (1–5)',
    description: 'Subjective reflection score for quality or feel.',
  },
  {
    type: 'journal',
    label: 'Journal entry',
    description: 'Short dated reflection or log note.',
  },
];

export function isBuiltInEnabled(sectionId: BuiltInSectionId, prefs: SectionPref[]): boolean {
  const found = prefs.find((p) => p.id === sectionId);
  return found ? found.enabled : true;
}

export function formatShortDateLabel(dateKey: string): string {
  try {
    return format(parseISO(dateKey), 'MMM d');
  } catch {
    return dateKey;
  }
}

export function getDateSetForRange(
  range: InsightsRange,
  anchorDateKey: string,
  allDates: string[]
): Set<string> | null {
  if (range === 'all') return null;
  const days = range === '7d' ? 7 : 30;
  const windowKeys = getLastNDays(anchorDateKey, days);
  // Ensure future-dated entries aren't dropped unexpectedly in dev testing
  void allDates;
  return new Set(windowKeys);
}

export function filterByRange<T extends { date: string }>(
  records: T[],
  range: InsightsRange,
  anchorDateKey: string
): T[] {
  if (range === 'all') return [...records].sort((a, b) => a.date.localeCompare(b.date));
  const days = range === '7d' ? 7 : 30;
  const allowed = new Set(getLastNDays(anchorDateKey, days));
  return records
    .filter((r) => allowed.has(r.date))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function formatMinutesCompact(totalMinutes: number): string {
  if (totalMinutes <= 0) return '0m';
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export interface CheckInSeriesPoint {
  date: string;
  label: string;
  mood: number | null;
  moodLabel: string | null;
  energy: number | null;
  energyLabel: string | null;
}

export function buildCheckInSummary(
  checkIns: CheckInLog[],
  range: InsightsRange,
  anchorDateKey: string
): {
  points: CheckInSeriesPoint[];
  moodCount: number;
  energyCount: number;
  moodDistribution: Array<{ level: number; label: string; count: number }>;
  energyDistribution: Array<{ level: number; label: string; count: number }>;
} {
  const scoped = filterByRange(checkIns, range, anchorDateKey).filter(
    (c) => c.mood !== null || c.energy !== null
  );
  const points: CheckInSeriesPoint[] = scoped.map((c) => ({
    date: c.date,
    label: formatShortDateLabel(c.date),
    mood: c.mood,
    moodLabel: c.mood ? MOOD_LABELS[c.mood] ?? null : null,
    energy: c.energy,
    energyLabel: c.energy ? ENERGY_LABELS[c.energy] ?? null : null,
  }));

  const moodDistribution = [1, 2, 3, 4, 5].map((level) => ({
    level,
    label: MOOD_LABELS[level],
    count: scoped.filter((c) => c.mood === level).length,
  }));
  const energyDistribution = [1, 2, 3, 4, 5].map((level) => ({
    level,
    label: ENERGY_LABELS[level],
    count: scoped.filter((c) => c.energy === level).length,
  }));

  return {
    points,
    moodCount: scoped.filter((c) => c.mood !== null).length,
    energyCount: scoped.filter((c) => c.energy !== null).length,
    moodDistribution,
    energyDistribution,
  };
}

export function buildWellbeingSummary(params: {
  waterLogs: WaterLog[];
  sleepLogs: SleepLog[];
  moveLogs: MoveLog[];
  range: InsightsRange;
  anchorDateKey: string;
}) {
  const water = filterByRange(params.waterLogs, params.range, params.anchorDateKey).filter((w) => w.glasses > 0);
  const sleep = filterByRange(params.sleepLogs, params.range, params.anchorDateKey).filter((s) => s.hours > 0);
  const move = filterByRange(params.moveLogs, params.range, params.anchorDateKey).filter((m) => m.minutes > 0);

  const avgWater = water.length > 0 ? Math.round((water.reduce((a, w) => a + w.glasses, 0) / water.length) * 10) / 10 : 0;
  const avgSleep = sleep.length > 0 ? Math.round((sleep.reduce((a, s) => a + s.hours, 0) / sleep.length) * 10) / 10 : 0;
  const totalMoveMinutes = move.reduce((a, m) => a + m.minutes, 0);
  const avgMoveMinutes = move.length > 0 ? Math.round(totalMoveMinutes / move.length) : 0;

  return {
    waterDays: water.length,
    avgWater,
    waterSeries: water.map((w) => ({
      date: w.date,
      label: formatShortDateLabel(w.date),
      value: w.glasses,
      target: w.target > 0 ? w.target : undefined,
    })),
    sleepDays: sleep.length,
    avgSleep,
    sleepSeries: sleep.map((s) => ({
      date: s.date,
      label: formatShortDateLabel(s.date),
      value: s.hours,
      target: s.target > 0 ? s.target : undefined,
    })),
    moveDays: move.length,
    totalMoveMinutes,
    avgMoveMinutes,
    moveSeries: move.map((m) => ({
      date: m.date,
      label: formatShortDateLabel(m.date),
      value: m.minutes,
      target: m.target > 0 ? m.target : undefined,
    })),
  };
}

export function buildItemDurationBreakdown(
  logs: ActivityLog[],
  items: InsightItem[],
  parentKind: InsightItem['kind']
): Array<{ name: string; minutes: number; sessions: number }> {
  const parents = items.filter((i) => i.kind === parentKind);
  const parentNameById = new Map(parents.map((p) => [p.id, p.title]));
  const itemToParent = new Map<string, string>();
  for (const item of items) {
    if (item.kind === parentKind) {
      itemToParent.set(item.id, item.id);
    } else if (item.parentId && parentNameById.has(item.parentId)) {
      itemToParent.set(item.id, item.parentId);
    }
  }

  const buckets = new Map<string, { name: string; minutes: number; sessions: number }>();
  for (const log of logs) {
    const resolvedId = log.itemId ? itemToParent.get(log.itemId) ?? log.itemId : '__general__';
    const name =
      resolvedId === '__general__'
        ? 'General'
        : parentNameById.get(resolvedId) ?? log.title ?? 'General';
    const cur = buckets.get(resolvedId) ?? { name, minutes: 0, sessions: 0 };
    cur.minutes += log.durationMinutes ?? 0;
    cur.sessions += 1;
    buckets.set(resolvedId, cur);
  }

  return Array.from(buckets.values()).sort((a, b) => b.minutes - a.minutes || b.sessions - a.sessions);
}

export function buildSectionActivityDistribution(params: {
  prefs: SectionPref[];
  customSections: CustomSection[];
  readingLogs: ReadingLog[];
  waterLogs: WaterLog[];
  sleepLogs: SleepLog[];
  moveLogs: MoveLog[];
  checkIns: CheckInLog[];
  activityLogs: ActivityLog[];
  range: InsightsRange;
  anchorDateKey: string;
}): Array<{ id: string; name: string; entries: number }> {
  const results: Array<{ id: string; name: string; entries: number }> = [];

  if (isBuiltInEnabled('reading', params.prefs)) {
    const readingEntries =
      filterByRange(params.readingLogs, params.range, params.anchorDateKey).filter((r) => r.pages > 0).length +
      filterByRange(
        params.activityLogs.filter((l) => l.sectionId === 'reading'),
        params.range,
        params.anchorDateKey
      ).length;
    results.push({ id: 'reading', name: 'Reading Room', entries: readingEntries });
  }

  if (isBuiltInEnabled('academics', params.prefs)) {
    const count = filterByRange(
      params.activityLogs.filter((l) => l.sectionId === 'academics'),
      params.range,
      params.anchorDateKey
    ).length;
    results.push({ id: 'academics', name: 'Academics', entries: count });
  }

  if (isBuiltInEnabled('work', params.prefs)) {
    const count = filterByRange(
      params.activityLogs.filter((l) => l.sectionId === 'work'),
      params.range,
      params.anchorDateKey
    ).length;
    results.push({ id: 'work', name: 'Work', entries: count });
  }

  if (isBuiltInEnabled('fitness', params.prefs)) {
    const well =
      filterByRange(params.waterLogs, params.range, params.anchorDateKey).filter((w) => w.glasses > 0).length +
      filterByRange(params.sleepLogs, params.range, params.anchorDateKey).filter((s) => s.hours > 0).length +
      filterByRange(params.moveLogs, params.range, params.anchorDateKey).filter((m) => m.minutes > 0).length +
      filterByRange(params.checkIns, params.range, params.anchorDateKey).filter(
        (c) => c.mood !== null || c.energy !== null
      ).length;
    results.push({ id: 'fitness', name: 'Fitness & Wellbeing', entries: well });
  }

  if (isBuiltInEnabled('learning', params.prefs)) {
    const count = filterByRange(
      params.activityLogs.filter((l) => l.sectionId === 'learning'),
      params.range,
      params.anchorDateKey
    ).length;
    results.push({ id: 'learning', name: 'Learning & Skills', entries: count });
  }

  for (const cs of params.customSections) {
    if (!cs.enabled || cs.archived) continue;
    const count = filterByRange(
      params.activityLogs.filter((l) => l.sectionId === cs.id),
      params.range,
      params.anchorDateKey
    ).length;
    results.push({ id: cs.id, name: cs.name, entries: count });
  }

  return results;
}

export interface TrackerSummary {
  tracker: CustomTrackerDef;
  entryCount: number;
  totalValue: number;
  avgValue: number;
  completedCount: number;
  series: Array<{ date: string; label: string; value: number }>;
}

export function buildCustomTrackerSummaries(
  section: CustomSection,
  logs: ActivityLog[],
  range: InsightsRange,
  anchorDateKey: string
): TrackerSummary[] {
  const scoped = filterByRange(
    logs.filter((l) => l.sectionId === section.id),
    range,
    anchorDateKey
  );

  return section.trackers.map((tracker) => {
    const tLogs = scoped.filter((l) => l.trackerId === tracker.id);
    let totalValue = 0;
    let completedCount = 0;
    const byDate = new Map<string, number>();

    for (const l of tLogs) {
      let pt = 0;
      if (tracker.type === 'duration' || tracker.type === 'session') {
        pt = l.durationMinutes ?? l.value ?? 0;
      } else if (tracker.type === 'count') {
        pt = l.value ?? 0;
      } else if (tracker.type === 'rating') {
        pt = l.rating ?? l.value ?? 0;
      } else if (tracker.type === 'completion') {
        pt = l.completed ? 1 : 0;
        if (l.completed) completedCount += 1;
      } else {
        pt = 1;
      }
      totalValue += pt;
      byDate.set(l.date, (byDate.get(l.date) ?? 0) + pt);
    }

    const avgValue =
      tLogs.length > 0 ? Math.round((totalValue / tLogs.length) * 10) / 10 : 0;

    const series = Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, value]) => ({
        date,
        label: formatShortDateLabel(date),
        value,
      }));

    return {
      tracker,
      entryCount: tLogs.length,
      totalValue: Math.round(totalValue * 10) / 10,
      avgValue,
      completedCount,
      series,
    };
  });
}

export interface RecentActivityEntry {
  id: string;
  date: string;
  sectionId: string;
  sectionLabel: string;
  title: string;
  detail: string;
  sortKey: string;
}

export function buildRecentActivityFeed(params: {
  activityLogs: ActivityLog[];
  readingLogs: ReadingLog[];
  waterLogs: WaterLog[];
  sleepLogs: SleepLog[];
  moveLogs: MoveLog[];
  checkIns: CheckInLog[];
  customSections: CustomSection[];
  limit?: number;
}): RecentActivityEntry[] {
  const customName = new Map(params.customSections.map((c) => [c.id, c.name]));
  const builtInName = new Map(BUILT_IN_SECTIONS.map((b) => [b.id, b.label]));
  const items: RecentActivityEntry[] = [];

  for (const l of params.activityLogs) {
    const label = builtInName.get(l.sectionId as BuiltInSectionId) ?? customName.get(l.sectionId);
    if (!label) continue; // Skip orphaned logs whose custom section was removed
    const parts: string[] = [];
    if (l.durationMinutes) parts.push(formatMinutesCompact(l.durationMinutes));
    if (l.value !== undefined && l.kind === 'count') parts.push(`${l.value} ${l.unit ?? ''}`.trim());
    if (l.rating) parts.push(`Rated ${l.rating}/5`);
    if (l.kind === 'completion') parts.push(l.completed ? 'Completed' : 'Logged');
    if (l.note) parts.push(l.note.slice(0, 48));
    items.push({
      id: l.id,
      date: l.date,
      sectionId: l.sectionId,
      sectionLabel: label,
      title: l.title,
      detail: parts.join(' · ') || 'Logged',
      sortKey: `${l.date}_${l.createdAt}`,
    });
  }

  for (const r of params.readingLogs) {
    if (r.pages <= 0) continue;
    items.push({
      id: `read_${r.date}`,
      date: r.date,
      sectionId: 'reading',
      sectionLabel: 'Reading Room',
      title: r.bookTitle || 'Reading session',
      detail: `${r.pages} pages`,
      sortKey: `${r.date}_${r.updatedAt}`,
    });
  }

  for (const w of params.waterLogs) {
    if (w.glasses <= 0) continue;
    items.push({
      id: `water_${w.date}`,
      date: w.date,
      sectionId: 'fitness',
      sectionLabel: 'Fitness & Wellbeing',
      title: 'Water intake',
      detail: w.target > 0 ? `${w.glasses}/${w.target} glasses` : `${w.glasses} glasses`,
      sortKey: `${w.date}_${w.updatedAt}`,
    });
  }

  for (const s of params.sleepLogs) {
    if (s.hours <= 0) continue;
    items.push({
      id: `sleep_${s.date}`,
      date: s.date,
      sectionId: 'fitness',
      sectionLabel: 'Fitness & Wellbeing',
      title: 'Sleep logged',
      detail: `${s.hours}h`,
      sortKey: `${s.date}_${s.updatedAt}`,
    });
  }

  for (const m of params.moveLogs) {
    if (m.minutes <= 0) continue;
    items.push({
      id: `move_${m.date}`,
      date: m.date,
      sectionId: 'fitness',
      sectionLabel: 'Fitness & Wellbeing',
      title: 'Exercise logged',
      detail: `${m.minutes} min`,
      sortKey: `${m.date}_${m.updatedAt}`,
    });
  }

  for (const c of params.checkIns) {
    if (c.mood === null && c.energy === null) continue;
    const parts: string[] = [];
    if (c.mood) parts.push(`Mood: ${MOOD_LABELS[c.mood]}`);
    if (c.energy) parts.push(`Energy: ${ENERGY_LABELS[c.energy]}`);
    items.push({
      id: `chk_${c.date}`,
      date: c.date,
      sectionId: 'fitness',
      sectionLabel: 'Fitness & Wellbeing',
      title: 'Daily check-in',
      detail: parts.join(' · '),
      sortKey: `${c.date}_${c.updatedAt}`,
    });
  }

  return items
    .sort((a, b) => b.sortKey.localeCompare(a.sortKey))
    .slice(0, params.limit ?? 14);
}

/**
 * UX-15: Map internal section IDs (e.g. `csec_abc123` or built-in keys) to clean
 * human-readable labels, gracefully hiding raw internal IDs if a section was removed.
 */
export function resolveSectionLabel(
  sectionId: string | undefined,
  customSections: Array<{ id: string; name: string }>
): string | null {
  if (!sectionId) return null;
  const builtIn = BUILT_IN_SECTIONS.find((b) => b.id === sectionId);
  if (builtIn) return builtIn.label;
  const custom = customSections.find((c) => c.id === sectionId);
  if (custom) return custom.name;
  if (sectionId.startsWith('csec_')) return 'Custom Section';
  return sectionId;
}
