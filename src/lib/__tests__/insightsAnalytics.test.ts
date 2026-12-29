import { describe, expect, it } from 'vitest';
import {
  ENERGY_LABELS,
  MOOD_LABELS,
  buildCheckInSummary,
  buildCustomTrackerSummaries,
  buildItemDurationBreakdown,
  buildRecentActivityFeed,
  buildSectionActivityDistribution,
  buildWellbeingSummary,
  formatMinutesCompact,
  isBuiltInEnabled,
} from '../insightsAnalytics';
import type { ActivityLog, CustomSection, InsightItem } from '../../types/models';

describe('insightsAnalytics (v1.2.0)', () => {
  it('preserves exact ordinal Mood & Energy labels and ignores unlogged days', () => {
    expect(MOOD_LABELS[1]).toBe('Rough');
    expect(MOOD_LABELS[5]).toBe('Great');
    expect(ENERGY_LABELS[1]).toBe('Empty');
    expect(ENERGY_LABELS[5]).toBe('Full');

    const res = buildCheckInSummary(
      [
        { date: '2026-12-27', mood: 2, energy: 3, updatedAt: 'a' },
        { date: '2026-12-28', mood: null, energy: null, updatedAt: 'b' },
        { date: '2026-12-29', mood: 5, energy: null, updatedAt: 'c' },
        { date: '2026-11-01', mood: 1, energy: 1, updatedAt: 'd' },
      ],
      '7d',
      '2026-12-29'
    );

    expect(res.points.length).toBe(2);
    expect(res.moodCount).toBe(2);
    expect(res.energyCount).toBe(1);
    expect(res.moodDistribution.find((d) => d.label === 'Great')?.count).toBe(1);
    expect(res.moodDistribution.find((d) => d.label === 'Low')?.count).toBe(1);
    expect(res.energyDistribution.find((d) => d.label === 'Okay')?.count).toBe(1);
  });

  it('computes honest wellbeing averages ignoring unlogged zero days', () => {
    const res = buildWellbeingSummary({
      waterLogs: [
        { date: '2026-12-28', glasses: 6, target: 8, updatedAt: 'a' },
        { date: '2026-12-29', glasses: 0, target: 8, updatedAt: 'b' },
      ],
      sleepLogs: [
        { date: '2026-12-27', hours: 7, target: 7.5, updatedAt: 'a' },
        { date: '2026-12-28', hours: 8, target: 7.5, updatedAt: 'b' },
      ],
      moveLogs: [
        { date: '2026-12-29', minutes: 45, target: 30, updatedAt: 'a' },
      ],
      range: '7d',
      anchorDateKey: '2026-12-29',
    });

    expect(res.waterDays).toBe(1);
    expect(res.avgWater).toBe(6);
    expect(res.sleepDays).toBe(2);
    expect(res.avgSleep).toBe(7.5);
    expect(res.moveDays).toBe(1);
    expect(res.totalMoveMinutes).toBe(45);
    expect(formatMinutesCompact(95)).toBe('1h 35m');
  });

  it('rolls up topic durations into parent subjects and omits disabled sections from overview distribution', () => {
    const items: InsightItem[] = [
      {
        id: 'subj_phys',
        sectionId: 'academics',
        kind: 'subject',
        title: 'Physics',
        status: 'active',
        createdAt: 'x',
        updatedAt: 'x',
      },
      {
        id: 'top_opt',
        sectionId: 'academics',
        kind: 'topic',
        title: 'Optics',
        parentId: 'subj_phys',
        status: 'active',
        createdAt: 'x',
        updatedAt: 'x',
      },
    ];
    const logs: ActivityLog[] = [
      {
        id: 'l1',
        sectionId: 'academics',
        itemId: 'top_opt',
        date: '2026-12-29',
        kind: 'session',
        title: 'Refraction problems',
        durationMinutes: 60,
        createdAt: 'x',
      },
      {
        id: 'l2',
        sectionId: 'work',
        date: '2026-12-29',
        kind: 'session',
        title: 'Sprint planning',
        durationMinutes: 30,
        createdAt: 'y',
      },
    ];

    const breakdown = buildItemDurationBreakdown(
      logs.filter((l) => l.sectionId === 'academics'),
      items,
      'subject'
    );
    expect(breakdown).toEqual([{ name: 'Physics', minutes: 60, sessions: 1 }]);

    const prefs = [{ id: 'work' as const, enabled: false, updatedAt: 'x' }];
    expect(isBuiltInEnabled('work', prefs)).toBe(false);
    expect(isBuiltInEnabled('academics', prefs)).toBe(true);

    const dist = buildSectionActivityDistribution({
      prefs,
      customSections: [],
      readingLogs: [],
      waterLogs: [],
      sleepLogs: [],
      moveLogs: [],
      checkIns: [],
      activityLogs: logs,
      range: '7d',
      anchorDateKey: '2026-12-29',
    });
    expect(dist.some((d) => d.id === 'work')).toBe(false);
    expect(dist.find((d) => d.id === 'academics')?.entries).toBe(1);
  });

  it('auto-summarizes custom section trackers and builds unified recent feed', () => {
    const custom: CustomSection = {
      id: 'csec_photo',
      name: 'Photography',
      description: 'Street & astro',
      icon: 'camera',
      enabled: true,
      archived: false,
      sortOrder: 0,
      createdAt: 'x',
      updatedAt: 'x',
      trackers: [
        { id: 't_sess', label: 'Shoots', type: 'session', unit: 'min' },
        { id: 't_cnt', label: 'Edited', type: 'count', unit: 'photos' },
        { id: 't_rat', label: 'Feel', type: 'rating' },
        { id: 't_cmp', label: 'Backup done', type: 'completion' },
      ],
    };

    const logs: ActivityLog[] = [
      { id: '1', sectionId: 'csec_photo', trackerId: 't_sess', date: '2026-12-28', kind: 'session', title: 'Golden hour', durationMinutes: 50, createdAt: 'a' },
      { id: '2', sectionId: 'csec_photo', trackerId: 't_cnt', date: '2026-12-29', kind: 'count', title: 'Lightroom batch', value: 12, unit: 'photos', createdAt: 'b' },
      { id: '3', sectionId: 'csec_photo', trackerId: 't_rat', date: '2026-12-29', kind: 'rating', title: 'Evening review', rating: 4, createdAt: 'c' },
      { id: '4', sectionId: 'csec_photo', trackerId: 't_cmp', date: '2026-12-29', kind: 'completion', title: 'SD backup', completed: true, createdAt: 'd' },
    ];

    const summaries = buildCustomTrackerSummaries(custom, logs, '7d', '2026-12-29');
    expect(summaries.find((s) => s.tracker.id === 't_sess')?.totalValue).toBe(50);
    expect(summaries.find((s) => s.tracker.id === 't_cnt')?.totalValue).toBe(12);
    expect(summaries.find((s) => s.tracker.id === 't_rat')?.avgValue).toBe(4);
    expect(summaries.find((s) => s.tracker.id === 't_cmp')?.completedCount).toBe(1);

    const feed = buildRecentActivityFeed({
      activityLogs: logs,
      readingLogs: [{ date: '2026-12-29', pages: 18, target: 20, bookTitle: 'Dune', updatedAt: 'z' }],
      waterLogs: [],
      sleepLogs: [],
      moveLogs: [],
      checkIns: [{ date: '2026-12-29', mood: 4, energy: 3, updatedAt: 'y' }],
      customSections: [custom],
      limit: 10,
    });
    expect(feed.length).toBe(6);
    expect(feed[0].sectionLabel).toBe('Reading Room');
  });
});
