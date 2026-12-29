import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Activity, Droplet, Moon } from 'lucide-react';
import { db } from '../../../db/database';
import {
  ENERGY_LABELS,
  MOOD_LABELS,
  buildCheckInSummary,
  buildWellbeingSummary,
  formatMinutesCompact,
  type InsightsRange,
} from '../../../lib/insightsAnalytics';
import { getTodayKey } from '../../../lib/dates';
import type { ModuleTabId } from '../../../types/models';
import { ModuleShell } from '../shared/ModuleShell';
import { SectionNotesPanel } from '../shared/SectionNotesPanel';
import { DistributionBarChart, MetricAreaChart, OrdinalTrendChart } from '../shared/TrendCharts';
import { ArtWellbeing } from '../../../components/art/Illustrations';

interface FitnessWellbeingModuleProps {
  enabled: boolean;
  onToggleEnabled: () => void;
  onBack?: () => void;
  waterTarget: number;
  sleepTarget: number;
  moveTargetMinutes: number;
}

export function FitnessWellbeingModule({
  enabled,
  onToggleEnabled,
  onBack,
  waterTarget,
  sleepTarget,
  moveTargetMinutes,
}: FitnessWellbeingModuleProps) {
  const [tab, setTab] = useState<ModuleTabId>('overview');
  const [range, setRange] = useState<InsightsRange>('30d');
  const todayKey = getTodayKey();

  const data = useLiveQuery(async () => {
    const [waterLogs, sleepLogs, moveLogs, checkIns] = await Promise.all([
      db.waterLogs.toArray(),
      db.sleepLogs.toArray(),
      db.moveLogs.toArray(),
      db.checkIns.toArray(),
    ]);
    return { waterLogs, sleepLogs, moveLogs, checkIns };
  }, []);

  const waterLogs = data?.waterLogs ?? [];
  const sleepLogs = data?.sleepLogs ?? [];
  const moveLogs = data?.moveLogs ?? [];
  const checkIns = data?.checkIns ?? [];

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

  const checkInSummary = useMemo(
    () => buildCheckInSummary(checkIns, range, todayKey),
    [checkIns, range, todayKey]
  );

  const historyRows = useMemo(() => {
    const dates = new Set<string>();
    waterLogs.forEach((w) => w.glasses > 0 && dates.add(w.date));
    sleepLogs.forEach((s) => s.hours > 0 && dates.add(s.date));
    moveLogs.forEach((m) => m.minutes > 0 && dates.add(m.date));
    checkIns.forEach((c) => (c.mood !== null || c.energy !== null) && dates.add(c.date));

    const waterBy = new Map(waterLogs.map((w) => [w.date, w]));
    const sleepBy = new Map(sleepLogs.map((s) => [s.date, s]));
    const moveBy = new Map(moveLogs.map((m) => [m.date, m]));
    const checkBy = new Map(checkIns.map((c) => [c.date, c]));

    return Array.from(dates)
      .sort((a, b) => b.localeCompare(a))
      .map((date) => ({
        date,
        water: waterBy.get(date),
        sleep: sleepBy.get(date),
        move: moveBy.get(date),
        checkIn: checkBy.get(date),
      }));
  }, [waterLogs, sleepLogs, moveLogs, checkIns]);

  return (
    <ModuleShell
      title="Fitness & Wellbeing"
      subtitle="Unified trends for water, sleep, exercise, mood, and energy logged from Today."
      icon={Activity}
      workspaceLabel="Check-Ins"
      activeTab={tab}
      onChangeTab={setTab}
      onBack={onBack}
      enabled={enabled}
      onToggleEnabled={onToggleEnabled}
      headerRight={
        <div className="inline-flex rounded-full border border-white/10 bg-black/25 p-0.5 text-[11px]">
          {(['7d', '30d', 'all'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-full px-2.5 py-1 font-semibold cursor-pointer ${
                range === r ? 'nap-nav-active' : 'text-[var(--nap-text-secondary)]'
              }`}
            >
              {r === 'all' ? 'All' : r.toUpperCase()}
            </button>
          ))}
        </div>
      }
    >
      {tab === 'overview' && (
        <div className="space-y-3">
          {/* Summary cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="nap-card p-4">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">
                <Droplet className="h-3 w-3 text-[var(--nap-accent-bright)]" /> Water avg
              </div>
              <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-text-main)] tabular-nums">
                {wellbeing.waterDays > 0 ? wellbeing.avgWater : '—'}
              </div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">
                {wellbeing.waterDays > 0
                  ? `${wellbeing.waterDays} day${wellbeing.waterDays === 1 ? '' : 's'} logged${waterTarget > 0 ? ` · target ${waterTarget}` : ''}`
                  : 'No water logs in range'}
              </div>
            </div>

            <div className="nap-card p-4">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">
                <Moon className="h-3 w-3 text-[var(--nap-accent-bright)]" /> Sleep avg
              </div>
              <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-text-main)] tabular-nums">
                {wellbeing.sleepDays > 0 ? `${wellbeing.avgSleep}h` : '—'}
              </div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">
                {wellbeing.sleepDays > 0
                  ? `${wellbeing.sleepDays} night${wellbeing.sleepDays === 1 ? '' : 's'} · target ${sleepTarget}h`
                  : 'No sleep logs in range'}
              </div>
            </div>

            <div className="nap-card p-4">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">
                <Activity className="h-3 w-3 text-[var(--nap-accent-bright)]" /> Exercise
              </div>
              <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-text-main)] tabular-nums">
                {wellbeing.moveDays > 0 ? formatMinutesCompact(wellbeing.totalMoveMinutes) : '—'}
              </div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">
                {wellbeing.moveDays > 0
                  ? `${wellbeing.moveDays} active day${wellbeing.moveDays === 1 ? '' : 's'} · avg ${wellbeing.avgMoveMinutes}m`
                  : 'No exercise logs in range'}
              </div>
            </div>

            <div className="nap-card p-4">
              <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">Check-ins</div>
              <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-accent-bright)] tabular-nums">
                {checkInSummary.points.length}
              </div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">
                {checkInSummary.moodCount} mood · {checkInSummary.energyCount} energy logs
              </div>
            </div>
          </div>

          {/* Water & Sleep charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <section className="nap-card p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="nap-card-label">Water Intake</h3>
                <span className="text-[11px] text-[var(--nap-text-muted)]">glasses / day</span>
              </div>
              <MetricAreaChart
                data={wellbeing.waterSeries}
                unit="glasses"
                target={waterTarget > 0 ? waterTarget : undefined}
                emptyMessage="Log water on Today to view hydration trends."
                gradientId="nap-water-trend"
              />
            </section>

            <section className="nap-card p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="nap-card-label">Sleep Duration</h3>
                <span className="text-[11px] text-[var(--nap-text-muted)]">hours / night</span>
              </div>
              <MetricAreaChart
                data={wellbeing.sleepSeries}
                unit="h"
                target={sleepTarget > 0 ? sleepTarget : undefined}
                emptyMessage="Log sleep on Today to view sleep trends."
                gradientId="nap-sleep-trend"
              />
            </section>
          </div>

          {/* Exercise chart */}
          <section className="nap-card p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="nap-card-label">Exercise Duration</h3>
              <span className="text-[11px] text-[var(--nap-text-muted)]">minutes logged per day</span>
            </div>
            <MetricAreaChart
              data={wellbeing.moveSeries}
              unit="min"
              target={moveTargetMinutes > 0 ? moveTargetMinutes : undefined}
              emptyMessage="Log exercise minutes on Today to track activity consistency."
              gradientId="nap-move-trend"
            />
          </section>

          <p className="px-1 text-[11px] text-[var(--nap-text-muted)]">
            All metrics reflect only dates you explicitly recorded on Today. Missing days are left unlogged rather than estimated.
          </p>
        </div>
      )}

      {tab === 'workspace' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <section className="nap-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="nap-card-label">Mood Over Time</h3>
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
                emptyMessage="Record your mood on Today → Check-In to build your personal reflection timeline."
              />
            </section>

            <section className="nap-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="nap-card-label">Energy Over Time</h3>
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
                emptyMessage="Record your energy on Today → Check-In to build your personal timeline."
              />
            </section>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <section className="nap-card p-5 space-y-3">
              <h3 className="nap-card-label">Mood Distribution</h3>
              <DistributionBarChart
                data={checkInSummary.moodDistribution.map((d) => ({ name: d.label, value: d.count }))}
                unit="days"
                emptyMessage="No mood check-ins recorded in this range."
              />
            </section>
            <section className="nap-card p-5 space-y-3">
              <h3 className="nap-card-label">Energy Distribution</h3>
              <DistributionBarChart
                data={checkInSummary.energyDistribution.map((d) => ({ name: d.label, value: d.count }))}
                unit="days"
                emptyMessage="No energy check-ins recorded in this range."
              />
            </section>
          </div>

          <p className="px-1 text-[11px] text-[var(--nap-text-muted)]">
            For personal reflection only — categories preserve your exact check-in labels and do not represent medical assessments or causal diagnoses.
          </p>
        </div>
      )}

      {tab === 'history' && (
        <section className="nap-card p-5 space-y-3">
          <h3 className="nap-card-label">Daily Wellbeing Log</h3>
          {historyRows.length === 0 ? (
            <div className="py-10 flex flex-col items-center gap-2 text-center text-xs text-[var(--nap-text-muted)]">
              <ArtWellbeing className="h-14 w-16 opacity-80" />
              <span>No wellbeing records logged yet. Entries from Today automatically populate this history.</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] uppercase tracking-wider text-[var(--nap-text-muted)]">
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 px-3">Water</th>
                    <th className="py-2 px-3">Sleep</th>
                    <th className="py-2 px-3">Exercise</th>
                    <th className="py-2 px-3">Mood</th>
                    <th className="py-2 pl-3">Energy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {historyRows.map((row) => (
                    <tr key={row.date} className="tabular-nums">
                      <td className="py-2.5 pr-4 font-semibold text-[var(--nap-text-main)] whitespace-nowrap">
                        {row.date}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--nap-text-secondary)]">
                        {row.water && row.water.glasses > 0 ? `${row.water.glasses} gl` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--nap-text-secondary)]">
                        {row.sleep && row.sleep.hours > 0 ? `${Number(row.sleep.hours.toFixed(2))}h` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--nap-text-secondary)]">
                        {row.move && row.move.minutes > 0 ? `${row.move.minutes}m` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--nap-accent-bright)]">
                        {row.checkIn?.mood ? MOOD_LABELS[row.checkIn.mood] : '—'}
                      </td>
                      <td className="py-2.5 pl-3 text-[var(--nap-accent-bright)]">
                        {row.checkIn?.energy ? ENERGY_LABELS[row.checkIn.energy] : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'notes' && (
        <SectionNotesPanel
          sectionId="fitness"
          sectionLabel="Fitness & Wellbeing"
          defaultCategory="Routines"
          placeholder="Training observations, sleep patterns, energy reflections..."
        />
      )}
    </ModuleShell>
  );
}
