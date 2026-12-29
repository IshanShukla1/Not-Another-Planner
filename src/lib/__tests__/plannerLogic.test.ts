import { describe, expect, it } from 'vitest';
import {
  buildYearActivityMap,
  computeGoalProgress,
  computeStreakStats,
  computeTodayCompletionPct,
  computeWeekStats,
  getHabitStreak,
  getLifeWheelSummary,
  getSevenNightSleepAvg,
  getWeeklyHabitCount,
  isEventOnDate,
  isRecurringTaskOnDate,
} from '../analytics';
import { parseQuickText } from '../nlpParser';
import { formatDurationLabel, formatMinutes, getWeekDates, shiftDateKey } from '../dates';
import {
  APPEARANCE_THEMES,
  DEFAULT_APPEARANCE_CONFIG,
  FONT_PACK_LIST,
  GLASS_PRESETS,
  THEME_LIST,
  TIME_OF_DAY_INTENSITY_MULT,
  getAppearanceConfig,
  getTimePeriod,
  isAppearanceEqual,
  resolveAppearance,
  resolveTheme,
} from '../themeEngine';
import type { Habit, StreakLog, StreakTracker, TaskItem } from '../../types/models';

describe('nlpParser', () => {
  it('parses recurring events with day list and time', () => {
    const res = parseQuickText('gym every mon wed fri 7am', '2026-12-29');
    expect(res.kind).toBe('event');
    expect(res.title.toLowerCase()).toContain('gym');
    expect(res.startMinutes).toBe(7 * 60);
    expect(res.repeatDays).toEqual([1, 3, 5]);
  });

  it('parses single event with weekday and duration', () => {
    const res = parseQuickText('focus block thu 2pm for 45 min', '2026-12-29');
    expect(res.kind).toBe('event');
    expect(res.startMinutes).toBe(14 * 60);
    expect(res.durationMinutes).toBe(45);
    expect(res.date).toBe('2026-12-31');
  });

  it('parses unscheduled task and note prefix', () => {
    const task = parseQuickText('buy flowers', '2026-12-29');
    expect(task.kind).toBe('task');
    expect(task.title).toBe('Buy flowers');

    const note = parseQuickText('note: remember book quote', '2026-12-29');
    expect(note.kind).toBe('note');
    expect(note.title).toBe('remember book quote');
  });
});

describe('streak calculations', () => {
  it('resets current streak on setback while keeping historical best', () => {
    const today = '2026-12-29';
    const tracker: StreakTracker = {
      id: 'str_1',
      title: 'No scrolling',
      kind: 'reduce',
      startDate: shiftDateKey(today, -15),
      milestoneTarget: 7,
      bestStreak: 9,
      archived: false,
      sortOrder: 0,
      createdAt: today,
    };
    const logs: StreakLog[] = [
      { id: 'l1', trackerId: 'str_1', date: shiftDateKey(today, -5), status: 'slipped', updatedAt: today },
      { id: 'l2', trackerId: 'str_1', date: today, status: 'slipped', updatedAt: today },
    ];
    const stats = computeStreakStats(tracker, logs, today);
    expect(stats.currentStreak).toBe(0);
    expect(stats.bestStreak).toBeGreaterThanOrEqual(10);
    expect(stats.todayStatus).toBe('slipped');
  });

  it('computes habit streak allowing today unchecked', () => {
    const today = '2026-12-29';
    const completions = [1, 2, 3].map((d) => ({
      id: `h1_${shiftDateKey(today, -d)}`,
      habitId: 'h1',
      date: shiftDateKey(today, -d),
      completed: true,
      completedAt: today,
    }));
    expect(getHabitStreak('h1', completions, today)).toBe(3);
  });
});

describe('analytics & aggregation', () => {
  const habits: Habit[] = [
    {
      id: 'h1',
      title: 'Move',
      recurrenceDays: [0, 1, 2, 3, 4, 5, 6],
      archived: false,
      sortOrder: 0,
      createdAt: '2026-12-01',
    },
  ];

  it('updates today completion % when habits, water, sleep change', () => {
    const base = computeTodayCompletionPct({
      dateKey: '2026-12-29',
      habits,
      habitCompletions: [],
      tasks: [],
      waterTarget: 8,
      moveTarget: 30,
      readingTarget: 20,
    });
    expect(base.pct).toBe(0);

    const updated = computeTodayCompletionPct({
      dateKey: '2026-12-29',
      habits,
      habitCompletions: [{ id: 'h1_2026-12-29', habitId: 'h1', date: '2026-12-29', completed: true, completedAt: 'x' }],
      tasks: [],
      waterLog: { date: '2026-12-29', glasses: 8, target: 8, updatedAt: 'x' },
      waterTarget: 8,
      sleepLog: { date: '2026-12-29', hours: 7.5, target: 7.5, updatedAt: 'x' },
      moveLog: { date: '2026-12-29', minutes: 30, target: 30, updatedAt: 'x' },
      moveTarget: 30,
      readingLog: { date: '2026-12-29', pages: 20, target: 20, bookTitle: 'A', updatedAt: 'x' },
      readingTarget: 20,
      checkInLog: { date: '2026-12-29', mood: 5, energy: 4, updatedAt: 'x' },
    });
    expect(updated.pct).toBe(100);
  });

  it('calculates 7-night sleep average ignoring unlogged nights', () => {
    const avg = getSevenNightSleepAvg(
      [
        { date: '2026-12-28', hours: 8, target: 7.5, updatedAt: 'x' },
        { date: '2026-12-27', hours: 6, target: 7.5, updatedAt: 'x' },
      ],
      '2026-12-29'
    );
    expect(avg.avg).toBe(7);
    expect(avg.days.length).toBe(7);
  });

  it('aggregates year activity heatmap accurately', () => {
    const res = buildYearActivityMap({
      year: 2027,
      habits,
      habitCompletions: [{ id: 'h1_2027-01-05', habitId: 'h1', date: '2027-01-05', completed: true, completedAt: 'x' }],
      tasks: [],
      waterLogs: [],
      sleepLogs: [],
      moveLogs: [],
      readingLogs: [],
      dailyLines: [],
      checkIns: [],
    });
    expect(res.days.length).toBe(365);
    expect(res.loggedDaysCount).toBe(1);
    const jan5 = res.days.find((d) => d.date === '2027-01-05');
    expect(jan5?.level).toBeGreaterThanOrEqual(1);
  });

  it('computes week stats and life wheel summary', () => {
    const tasks: TaskItem[] = [
      {
        id: 't1',
        title: 'Ship',
        bucket: 'plan',
        date: '2026-12-29',
        priority: 'high',
        category: 'Work',
        completed: true,
        sortOrder: 0,
        createdAt: 'x',
      },
    ];
    const ws = computeWeekStats({
      anchorDateKey: '2026-12-29',
      weekStart: 1,
      habits,
      habitCompletions: [],
      tasks,
      events: [],
      moveLogs: [{ date: '2026-12-29', minutes: 40, target: 30, updatedAt: 'x' }],
      sleepLogs: [],
    });
    expect(ws.tasksDone).toBe(1);
    expect(ws.moveMinutes).toBe(40);

    const summary = getLifeWheelSummary([
      { id: '1', year: 2027, key: 'fun', label: 'Fun', score: 4, sortOrder: 0, updatedAt: 'x' },
      { id: '2', year: 2027, key: 'work', label: 'Work', score: 8, sortOrder: 1, updatedAt: 'x' },
    ]);
    expect(summary.average).toBe(6);
    expect(summary.lowest?.label).toBe('Fun');
  });

  it('computes goal progress from milestones and formats dates', () => {
    expect(
      computeGoalProgress({
        id: 'g1',
        year: 2027,
        title: 'Test',
        description: '',
        category: 'Health',
        deadline: '2027-12-31',
        progress: 0,
        completed: false,
        featured: false,
        createdAt: 'x',
        updatedAt: 'x',
        milestones: [
          { id: 'm1', title: 'A', completed: true },
          { id: 'm2', title: 'B', completed: false },
        ],
      })
    ).toBe(50);

    expect(formatMinutes(19 * 60 + 30, '12h')).toBe('7:30pm');
    expect(formatMinutes(19 * 60 + 30, '24h')).toBe('19:30');
    expect(formatDurationLabel(90)).toBe('1h 30m');
    expect(getWeekDates('2026-12-29', 1).length).toBe(7);
  });
});

describe('dynamic time & day theme engine', () => {
  it('maps local hours to the four time-of-day periods', () => {
    expect(getTimePeriod(new Date(2026, 11, 29, 7, 0))).toBe('morning');
    expect(getTimePeriod(new Date(2026, 11, 29, 14, 0))).toBe('afternoon');
    expect(getTimePeriod(new Date(2026, 11, 29, 19, 0))).toBe('evening');
    expect(getTimePeriod(new Date(2026, 11, 29, 23, 0))).toBe('night');
    expect(getTimePeriod(new Date(2026, 11, 29, 3, 0))).toBe('night');
  });

  it('produces unique signatures across days while keeping chosen theme accent intact', () => {
    const monMorning = resolveTheme('auto', new Date(2026, 11, 28, 8, 0));
    const friEvening = resolveTheme('auto', new Date(2027, 0, 1, 18, 30));
    expect(monMorning.signature).not.toBe(friEvening.signature);
    expect(monMorning.dayAccent.accent).toBe('#55d98a');
    expect(friEvening.dayAccent.accent).toBe('#55d98a');
    expect(monMorning.dayAccent.dotColor).not.toBe(friEvening.dayAccent.dotColor);

    const classic = resolveTheme('classic', new Date(2027, 0, 1, 2, 0));
    expect(classic.signature).toBe('classic');
    expect(classic.dayAccent.accent).toBe('#55d98a');
  });

  it('defines 7 distinct dark themes, 4 distinct font packs, and 3 ordered glass presets', () => {
    expect(THEME_LIST.length).toBe(7);
    expect(new Set(THEME_LIST.map((t) => t.bgCanvas)).size).toBe(7);
    expect(new Set(THEME_LIST.map((t) => t.accent)).size).toBe(7);
    expect(APPEARANCE_THEMES.emerald.isDefault).toBe(true);

    expect(FONT_PACK_LIST.length).toBe(4);
    expect(new Set(FONT_PACK_LIST.map((f) => f.fontDisplay)).size).toBe(4);
    expect(FONT_PACK_LIST.filter((f) => f.isDefault).map((f) => f.id)).toEqual(['neo-classic']);

    expect(GLASS_PRESETS.pure.blurPx).toBeLessThan(GLASS_PRESETS.liquid.blurPx);
    expect(GLASS_PRESETS.liquid.blurPx).toBeLessThan(GLASS_PRESETS.subtle.blurPx);
    expect(GLASS_PRESETS.subtle.blurPx).toBeLessThan(GLASS_PRESETS.rich.blurPx);
    expect(GLASS_PRESETS.pure.specularAlpha).toBeGreaterThan(GLASS_PRESETS.liquid.specularAlpha);
    expect(GLASS_PRESETS.subtle.glowMultiplier).toBeLessThan(GLASS_PRESETS.rich.glowMultiplier);

    expect(TIME_OF_DAY_INTENSITY_MULT.subtle).toBeLessThan(TIME_OF_DAY_INTENSITY_MULT.standard);
    expect(TIME_OF_DAY_INTENSITY_MULT.standard).toBeLessThan(TIME_OF_DAY_INTENSITY_MULT.pronounced);
  });

  it('resolves appearance safely with v1.0.0 backward compatibility and preview override', () => {
    const legacyAuto = getAppearanceConfig({ themeMode: 'auto' });
    expect(legacyAuto).toEqual({ ...DEFAULT_APPEARANCE_CONFIG, timeOfDayEnabled: true });

    const legacyClassic = getAppearanceConfig({ themeMode: 'classic' });
    expect(legacyClassic).toEqual({ ...DEFAULT_APPEARANCE_CONFIG, timeOfDayEnabled: false });

    const custom = {
      themeId: 'midnight' as const,
      fontPackId: 'editorial-calm' as const,
      glassIntensity: 'rich' as const,
      timeOfDayEnabled: true,
      timeOfDayIntensity: 'pronounced' as const,
    };
    expect(isAppearanceEqual(custom, { ...custom })).toBe(true);
    expect(isAppearanceEqual(custom, DEFAULT_APPEARANCE_CONFIG)).toBe(false);

    const previewed = resolveAppearance(custom, new Date(2027, 0, 1, 14, 0), 'night');
    expect(previewed.period).toBe('night');
    expect(previewed.periodProfile?.id).toBe('night');
    expect(previewed.theme.id).toBe('midnight');
    expect(previewed.fontPack.id).toBe('editorial-calm');
    expect(previewed.glass.id).toBe('rich');

    const disabled = resolveAppearance({ ...custom, timeOfDayEnabled: false }, new Date(2027, 0, 1, 23, 0), 'morning');
    expect(disabled.period).toBe('off');
    expect(disabled.periodProfile).toBeNull();
    expect(disabled.theme.id).toBe('midnight');

    const sanitized = getAppearanceConfig({
      appearance: {
        themeId: 'nonexistent' as unknown as 'emerald',
        fontPackId: 'unknown' as unknown as 'neo-classic',
        glassIntensity: 'extreme' as unknown as 'pure',
        timeOfDayEnabled: false,
        timeOfDayIntensity: 'max' as unknown as 'standard',
      },
    });
    expect(sanitized).toEqual({ ...DEFAULT_APPEARANCE_CONFIG, timeOfDayEnabled: false });
  });

  it('reports unrated life wheel honestly when all scores are zero', () => {
    const summary = getLifeWheelSummary([
      { id: '1', year: 2027, key: 'body', label: 'Body', score: 0, sortOrder: 0, updatedAt: 'x' },
      { id: '2', year: 2027, key: 'mind', label: 'Mind', score: 0, sortOrder: 1, updatedAt: 'x' },
    ]);
    expect(summary.ratedCount).toBe(0);
    expect(summary.average).toBe(0);
    expect(summary.lowest).toBeNull();
  });

  it('handles 2027 Board daily, alternate-day, and weekly task recurrence', () => {
    const mathTask: TaskItem = {
      id: 'm',
      title: 'Mathematics — Study',
      bucket: 'plan',
      priority: 'high',
      category: 'Boards',
      recurrencePattern: 'daily',
      recurrenceAnchorDate: '2027-01-01',
      recurrenceEndDate: '2027-03-09',
      completed: false,
      sortOrder: 0,
      createdAt: 'x',
    };
    const miscTask: TaskItem = {
      ...mathTask,
      id: 'misc',
      title: 'Miscellaneous Subject — Study',
      recurrencePattern: 'alternate',
    };
    const sundayJournal: TaskItem = {
      ...mathTask,
      id: 'sun',
      title: 'Weekly Journal',
      recurrencePattern: 'weekly',
      recurrenceAnchorDate: undefined,
      recurrenceEndDate: undefined,
      recurrenceDayOfWeek: 0,
    };

    expect(isRecurringTaskOnDate(mathTask, '2026-12-31')).toBe(false);
    expect(isRecurringTaskOnDate(mathTask, '2027-01-01')).toBe(true);
    expect(isRecurringTaskOnDate(mathTask, '2027-03-09')).toBe(true);
    expect(isRecurringTaskOnDate(mathTask, '2027-03-10')).toBe(false);

    expect(isRecurringTaskOnDate(miscTask, '2027-01-01')).toBe(true);
    expect(isRecurringTaskOnDate(miscTask, '2027-01-02')).toBe(false);
    expect(isRecurringTaskOnDate(miscTask, '2027-01-03')).toBe(true);

    // 2027-01-03 is a Sunday; 2027-01-04 is a Monday
    expect(isRecurringTaskOnDate(sundayJournal, '2027-01-03')).toBe(true);
    expect(isRecurringTaskOnDate(sundayJournal, '2027-01-04')).toBe(false);
  });

  it('matches multi-day all-day Board examination range and weekly exercise count', () => {
    const boards = {
      id: 'evt_b',
      title: 'Boards',
      date: '2027-02-19',
      endDate: '2027-03-09',
      startMinutes: 0,
      durationMinutes: 1440,
      allDay: true,
      category: 'focus' as const,
      color: '#3B6E4C',
      repeatDays: [],
      completed: false,
      createdAt: 'x',
      updatedAt: 'x',
    };
    expect(isEventOnDate(boards, '2027-02-18')).toBe(false);
    expect(isEventOnDate(boards, '2027-02-19')).toBe(true);
    expect(isEventOnDate(boards, '2027-03-01')).toBe(true);
    expect(isEventOnDate(boards, '2027-03-09')).toBe(true);
    expect(isEventOnDate(boards, '2027-03-10')).toBe(false);

    const wk = ['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09', '2027-01-10'];
    expect(
      getWeeklyHabitCount(
        'ex',
        [
          { id: '1', habitId: 'ex', date: '2027-01-04', completed: true, completedAt: 'x' },
          { id: '2', habitId: 'ex', date: '2027-01-06', completed: true, completedAt: 'x' },
          { id: '3', habitId: 'ex', date: '2027-01-03', completed: true, completedAt: 'x' },
        ],
        wk
      )
    ).toBe(2);
  });
});
