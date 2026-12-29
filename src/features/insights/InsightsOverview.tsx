import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Activity, ChevronRight, Clock, Sparkles } from 'lucide-react';
import { db } from '../../db/database';
import { getTodayKey } from '../../lib/dates';
import {
  BUILT_IN_SECTIONS,
  ENERGY_LABELS,
  MOOD_LABELS,
  buildCheckInSummary,
  buildRecentActivityFeed,
  buildSectionActivityDistribution,
  buildWellbeingSummary,
  formatMinutesCompact,
  isBuiltInEnabled,
  type InsightsRange,
} from '../../lib/insightsAnalytics';
import type { BuiltInSectionId } from '../../types/models';
import { resolveSectionIcon } from './shared/sectionIcons';
import { DistributionBarChart, OrdinalTrendChart } from './shared/TrendCharts';

interface InsightsOverviewProps {
  onOpenBuiltIn: (id: BuiltInSectionId) => void;
  onOpenCustom: (id: string) => void;
  onGoToSections: () => void;
  onGoToCustom: () => void;
}

export function InsightsOverview({
  onOpenBuiltIn,
  onOpenCustom,
  onGoToSections,
  onGoToCustom,
}: InsightsOverviewProps) {
  const [range, setRange] = useState<InsightsRange>('7d');
  const todayKey = getTodayKey();

  const data = useLiveQuery(async () => {
    const [
      sectionPrefs,
      customSections,
      readingLogs,
      readingItems,
      waterLogs,
      sleepLogs,
      moveLogs,
      checkIns,
      activityLogs,
      notes,
    ] = await Promise.all([
      db.sectionPrefs.toArray(),
      db.customSections.toArray(),
      db.readingLogs.toArray(),
      db.readingItems.toArray(),
      db.waterLogs.toArray(),
      db.sleepLogs.toArray(),
      db.moveLogs.toArray(),
      db.checkIns.toArray(),
      db.activityLogs.toArray(),
      db.notes.toArray(),
    ]);
    return {
      sectionPrefs,
      customSections,
      readingLogs,
      readingItems,
      waterLogs,
      sleepLogs,
      moveLogs,
      checkIns,
      activityLogs,
      notes,
    };
  }, []);

  const sectionPrefs = data?.sectionPrefs ?? [];
  const customSections = data?.customSections ?? [];
  const readingLogs = data?.readingLogs ?? [];
  const readingItems = data?.readingItems ?? [];
  const waterLogs = data?.waterLogs ?? [];
  const sleepLogs = data?.sleepLogs ?? [];
  const moveLogs = data?.moveLogs ?? [];
  const checkIns = data?.checkIns ?? [];
  const activityLogs = data?.activityLogs ?? [];
  const notes = data?.notes ?? [];

  const distribution = useMemo(
    () =>
      buildSectionActivityDistribution({
        prefs: sectionPrefs,
        customSections,
        readingLogs,
        waterLogs,
        sleepLogs,
        moveLogs,
        checkIns,
        activityLogs,
        range,
        anchorDateKey: todayKey,
      }),
    [
      sectionPrefs,
      customSections,
      readingLogs,
      waterLogs,
      sleepLogs,
      moveLogs,
      checkIns,
      activityLogs,
      range,
      todayKey,
    ]
  );

  const checkInSummary = useMemo(
    () => buildCheckInSummary(checkIns, range, todayKey),
    [checkIns, range, todayKey]
  );

  const wellbeing = useMemo(
    () =>
      buildWellbeingSummary({
        waterLogs,
        sleepLogs,
        moveLogs,
        range,
        anchorDateKey: todayKey,
      }),
    [waterLogs, sleepLogs, moveLogs, range, todayKey]
  );

  const recentFeed = useMemo(
    () =>
      buildRecentActivityFeed({
        activityLogs,
        readingLogs,
        waterLogs,
        sleepLogs,
        moveLogs,
        checkIns,
        customSections,
        limit: 10,
      }),
    [activityLogs, readingLogs, waterLogs, sleepLogs, moveLogs, checkIns, customSections]
  );

  const totalEntries = distribution.reduce((acc, d) => acc + d.entries, 0);
  const completedReads = readingItems.filter((i) => i.status === 'completed').length;
  const activeNotes = notes.filter((n) => !n.archived).length;
  const enabledBuiltIns = BUILT_IN_SECTIONS.filter((b) => isBuiltInEnabled(b.id, sectionPrefs));
  const enabledCustoms = customSections.filter((c) => c.enabled && !c.archived);

  return (
    <div className="space-y-3">
      {/* Header + Time Range Selector */}
      <section className="nap-card-hero p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80">
            <Sparkles className="h-3.5 w-3.5" />
            Activity & Reflection
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-wide text-[var(--nap-text-main)] leading-none">
            Insights Overview
          </h2>
          <p className="text-xs text-white/80">
            Every chart and summary below reflects only your real recorded entries — synced live with Today.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-white/20 bg-black/30 p-1 text-xs">
          {([
            ['7d', 'This Week'],
            ['30d', '30 Days'],
            ['all', 'All Time'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setRange(id)}
              className={`rounded-full px-3.5 py-1.5 font-semibold cursor-pointer transition-all ${
                range === id
                  ? 'nap-nav-active'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* Honest KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="nap-card p-4">
          <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">Recorded entries</div>
          <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-text-main)] tabular-nums">
            {totalEntries}
          </div>
          <div className="text-[11px] text-[var(--nap-text-secondary)]">
            {enabledBuiltIns.length + enabledCustoms.length} active section{enabledBuiltIns.length + enabledCustoms.length === 1 ? '' : 's'}
          </div>
        </div>

        <div className="nap-card p-4">
          <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">Sleep avg</div>
          <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-text-main)] tabular-nums">
            {wellbeing.sleepDays > 0 ? `${wellbeing.avgSleep}h` : '—'}
          </div>
          <div className="text-[11px] text-[var(--nap-text-secondary)]">
            {wellbeing.sleepDays > 0
              ? `${wellbeing.sleepDays} night${wellbeing.sleepDays === 1 ? '' : 's'} logged`
              : 'No sleep logged'}
          </div>
        </div>

        <div className="nap-card p-4">
          <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">Exercise time</div>
          <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-accent-bright)] tabular-nums">
            {wellbeing.moveDays > 0 ? formatMinutesCompact(wellbeing.totalMoveMinutes) : '—'}
          </div>
          <div className="text-[11px] text-[var(--nap-text-secondary)]">
            {wellbeing.moveDays > 0 ? `${wellbeing.moveDays} active day${wellbeing.moveDays === 1 ? '' : 's'}` : 'No exercise logged'}
          </div>
        </div>

        <div className="nap-card p-4">
          <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">Library & notes</div>
          <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-text-main)] tabular-nums">
            {activeNotes}
          </div>
          <div className="text-[11px] text-[var(--nap-text-secondary)]">
            notes · {completedReads} completed reads
          </div>
        </div>
      </div>

      {/* Mood & Energy Historical Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <section className="nap-card p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="nap-card-label">
              <Activity className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />
              Mood History
            </h3>
            <span className="text-[11px] text-[var(--nap-text-muted)]">Rough → Great</span>
          </div>
          <OrdinalTrendChart
            data={checkInSummary.points.map((p) => ({
              date: p.date,
              label: p.label,
              value: p.mood,
              textLabel: p.moodLabel,
            }))}
            labelsMap={MOOD_LABELS}
            seriesName="Mood"
            emptyMessage="Select your mood on Today → Check-In to build your personal trend."
          />
        </section>

        <section className="nap-card p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="nap-card-label">
              <Activity className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />
              Energy History
            </h3>
            <span className="text-[11px] text-[var(--nap-text-muted)]">Empty → Full</span>
          </div>
          <OrdinalTrendChart
            data={checkInSummary.points.map((p) => ({
              date: p.date,
              label: p.label,
              value: p.energy,
              textLabel: p.energyLabel,
            }))}
            labelsMap={ENERGY_LABELS}
            seriesName="Energy"
            emptyMessage="Select your energy on Today → Check-In to build your personal trend."
          />
        </section>
      </div>

      {/* Activity Distribution + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <section className="lg:col-span-6 nap-card p-5 space-y-2.5">
          <h3 className="nap-card-label">Activity by Section</h3>
          <DistributionBarChart
            data={distribution.map((d) => ({
              name:
                d.id === 'reading'
                  ? 'Reading'
                  : d.id === 'fitness'
                    ? 'Fitness'
                    : d.id === 'learning'
                      ? 'Learning'
                      : d.name,
              value: d.entries,
            }))}
            unit="entries"
            emptyMessage="Start logging in Today or any Insights section to see activity distribution."
          />
        </section>

        <section className="lg:col-span-6 nap-card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="nap-card-label">
              <Clock className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />
              Recent Activity
            </h3>
            <span className="text-[11px] text-[var(--nap-text-muted)]">Latest records</span>
          </div>

          {recentFeed.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--nap-text-muted)]">
              Your recent logs across Today, Reading Room, Academics, Work, and custom sections appear here.
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.06] max-h-[220px] overflow-y-auto pr-1">
              {recentFeed.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--nap-text-main)] truncate">{item.title}</div>
                    <div className="text-[10px] text-[var(--nap-text-muted)] truncate">
                      {item.sectionLabel} · {item.date}
                    </div>
                  </div>
                  <span className="text-[11px] text-[var(--nap-accent-bright)] font-medium shrink-0 tabular-nums">
                    {item.detail}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Quick Jump into Enabled Sections */}
      <section className="nap-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="nap-card-label">Your Active Sections</h3>
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={onGoToSections}
              className="text-[var(--nap-text-secondary)] hover:text-[var(--nap-text-main)] cursor-pointer"
            >
              Manage built-in
            </button>
            <button
              type="button"
              onClick={onGoToCustom}
              className="text-[var(--nap-accent-bright)] hover:underline cursor-pointer font-medium"
            >
              + Custom section
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {enabledBuiltIns.map((meta) => {
            const Icon = resolveSectionIcon(meta.id);
            const entries = distribution.find((d) => d.id === meta.id)?.entries ?? 0;
            return (
              <button
                key={meta.id}
                type="button"
                onClick={() => onOpenBuiltIn(meta.id)}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-black/20 p-3.5 text-left hover:border-[var(--nap-accent-bright)]/45 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="nap-icon-badge h-7 w-7 shrink-0">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--nap-text-main)] truncate">{meta.label}</div>
                    <div className="text-[10px] text-[var(--nap-text-muted)] tabular-nums">
                      {entries > 0 ? `${entries} entries` : meta.accentHint}
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-[var(--nap-text-muted)] shrink-0" />
              </button>
            );
          })}

          {enabledCustoms.map((cs) => {
            const Icon = resolveSectionIcon(cs.icon);
            const entries = distribution.find((d) => d.id === cs.id)?.entries ?? 0;
            return (
              <button
                key={cs.id}
                type="button"
                onClick={() => onOpenCustom(cs.id)}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-black/20 p-3.5 text-left hover:border-[var(--nap-accent-bright)]/45 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="nap-icon-badge h-7 w-7 shrink-0">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--nap-text-main)] truncate">{cs.name}</div>
                    <div className="text-[10px] text-[var(--nap-text-muted)] tabular-nums">
                      {entries > 0 ? `${entries} entries` : 'Custom section'}
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-[var(--nap-text-muted)] shrink-0" />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
