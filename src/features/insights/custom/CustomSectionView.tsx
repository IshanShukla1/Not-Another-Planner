import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Plus, Trash2 } from 'lucide-react';
import { db, createId } from '../../../db/database';
import { getTodayKey } from '../../../lib/dates';
import {
  buildCustomTrackerSummaries,
  formatMinutesCompact,
  type InsightsRange,
} from '../../../lib/insightsAnalytics';
import type { CustomSection, CustomTrackerDef, ModuleTabId } from '../../../types/models';
import { useToast } from '../../../components/ui/ToastProvider';
import { ModuleShell } from '../shared/ModuleShell';
import { SectionNotesPanel } from '../shared/SectionNotesPanel';
import { resolveSectionIcon } from '../shared/sectionIcons';
import { MetricAreaChart } from '../shared/TrendCharts';

interface CustomSectionViewProps {
  section: CustomSection;
  onBack: () => void;
  onToggleEnabled: () => void;
}

export function CustomSectionView({
  section,
  onBack,
  onToggleEnabled,
}: CustomSectionViewProps) {
  const [tab, setTab] = useState<ModuleTabId>('workspace');
  const [range, setRange] = useState<InsightsRange>('30d');
  const [activeTrackerId, setActiveTrackerId] = useState<string>(
    section.trackers[0]?.id ?? ''
  );
  const [entryDate, setEntryDate] = useState(() => getTodayKey());
  const [entryTitle, setEntryTitle] = useState('');
  const [entryValue, setEntryValue] = useState('');
  const [entryRating, setEntryRating] = useState(4);
  const [entryNote, setEntryNote] = useState('');
  const { pushToast } = useToast();
  const todayKey = getTodayKey();

  const logs = useLiveQuery(
    () => db.activityLogs.where('sectionId').equals(section.id).toArray(),
    [section.id]
  ) ?? [];

  const activeTracker: CustomTrackerDef | undefined =
    section.trackers.find((t) => t.id === activeTrackerId) ?? section.trackers[0];

  const summaries = useMemo(
    () => buildCustomTrackerSummaries(section, logs, range, todayKey),
    [section, logs, range, todayKey]
  );

  const Icon = resolveSectionIcon(section.icon);

  const submitEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTracker) return;
    const numeric = Number(entryValue);
    const hasNum = Number.isFinite(numeric) && numeric >= 0 && entryValue.trim() !== '';

    await db.activityLogs.add({
      id: createId('clog'),
      sectionId: section.id,
      trackerId: activeTracker.id,
      date: entryDate || todayKey,
      kind: activeTracker.type,
      title: entryTitle.trim() || activeTracker.label,
      durationMinutes:
        activeTracker.type === 'duration' || activeTracker.type === 'session'
          ? hasNum
            ? numeric
            : undefined
          : undefined,
      value: activeTracker.type === 'count' ? (hasNum ? numeric : 1) : undefined,
      unit: activeTracker.unit,
      rating: activeTracker.type === 'rating' ? entryRating : undefined,
      completed: activeTracker.type === 'completion' ? true : undefined,
      note: entryNote.trim() || undefined,
      createdAt: new Date().toISOString(),
    });

    setEntryTitle('');
    setEntryValue('');
    setEntryNote('');
    pushToast({ text: `Logged "${activeTracker.label}".`, variant: 'success' });
  };

  const removeLog = async (id: string) => {
    const snap = await db.activityLogs.get(id);
    await db.activityLogs.delete(id);
    if (snap) {
      pushToast({
        text: `Deleted "${snap.title}".`,
        variant: 'undo',
        onUndo: async () => {
          await db.activityLogs.put(snap);
        },
      });
    }
  };

  return (
    <ModuleShell
      title={section.name}
      subtitle={section.description || 'Custom activity tracking section'}
      icon={Icon}
      workspaceLabel="Track"
      activeTab={tab}
      onChangeTab={setTab}
      onBack={onBack}
      backLabel="Back to custom sections"
      enabled={section.enabled}
      onToggleEnabled={onToggleEnabled}
      headerRight={
        tab === 'overview' ? (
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
        ) : undefined
      }
    >
      {tab === 'workspace' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-5">
            <form onSubmit={submitEntry} className="nap-card p-5 space-y-3">
              <div className="nap-card-label">
                <Plus className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />
                Log Activity
              </div>

              {section.trackers.length === 0 ? (
                <p className="text-xs text-[var(--nap-text-muted)]">
                  No trackers configured for this section.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {section.trackers.map((t) => {
                      const active = activeTracker?.id === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setActiveTrackerId(t.id)}
                          className={`rounded-full px-3 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                            active
                              ? 'nap-nav-active'
                              : 'border border-white/10 bg-white/[0.04] text-[var(--nap-text-secondary)] hover:text-[var(--nap-text-main)]'
                          }`}
                        >
                          {t.label}
                        </button>
                      );
                    })}
                  </div>

                  {activeTracker && (
                    <div className="space-y-2.5 pt-1">
                      <input
                        type="date"
                        value={entryDate}
                        onChange={(e) => setEntryDate(e.target.value)}
                        className="nap-pill-input w-full rounded-xl px-3 py-2 text-xs tabular-nums"
                      />

                      <input
                        value={entryTitle}
                        onChange={(e) => setEntryTitle(e.target.value)}
                        placeholder={`${activeTracker.label} title (optional)`}
                        className="nap-pill-input w-full rounded-xl px-3 py-2 text-xs"
                      />

                      {(activeTracker.type === 'duration' ||
                        activeTracker.type === 'session' ||
                        activeTracker.type === 'count') && (
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={entryValue}
                          onChange={(e) => setEntryValue(e.target.value)}
                          placeholder={
                            activeTracker.type === 'count'
                              ? `Count (${activeTracker.unit || 'items'})`
                              : 'Duration in minutes'
                          }
                          className="nap-pill-input w-full rounded-xl px-3 py-2 text-xs tabular-nums"
                        />
                      )}

                      {activeTracker.type === 'rating' && (
                        <div className="flex items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((r) => (
                            <button
                              key={r}
                              type="button"
                              onClick={() => setEntryRating(r)}
                              className={`flex-1 rounded-xl border py-2 text-xs font-bold cursor-pointer transition-colors ${
                                entryRating === r
                                  ? 'border-[var(--nap-accent-bright)] bg-[var(--nap-accent)]/20 text-[var(--nap-accent-bright)]'
                                  : 'border-white/10 bg-black/20 text-[var(--nap-text-secondary)]'
                              }`}
                            >
                              {r}
                            </button>
                          ))}
                        </div>
                      )}

                      <textarea
                        rows={activeTracker.type === 'journal' ? 4 : 2}
                        value={entryNote}
                        onChange={(e) => setEntryNote(e.target.value)}
                        placeholder={
                          activeTracker.type === 'journal'
                            ? 'Write your reflection...'
                            : 'Optional note or observation...'
                        }
                        className="nap-pill-input w-full rounded-xl px-3 py-2 text-xs resize-none"
                      />

                      <button type="submit" className="nap-glow-btn w-full rounded-xl py-2 text-xs cursor-pointer">
                        {activeTracker.type === 'completion' ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Check className="h-3.5 w-3.5" /> Mark Done
                          </span>
                        ) : (
                          `Save ${activeTracker.label}`
                        )}
                      </button>
                    </div>
                  )}
                </>
              )}
            </form>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <section className="nap-card p-5 space-y-3">
              <h3 className="nap-card-label">Configured Trackers ({section.trackers.length})</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {summaries.map((s) => (
                  <div
                    key={s.tracker.id}
                    className="rounded-xl border border-white/[0.08] bg-black/20 p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--nap-text-main)]">
                        {s.tracker.label}
                      </span>
                      <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--nap-text-muted)]">
                        {s.tracker.type}
                      </span>
                    </div>
                    <div className="font-display text-2xl font-bold text-[var(--nap-accent-bright)] tabular-nums">
                      {s.tracker.type === 'duration' || s.tracker.type === 'session'
                        ? formatMinutesCompact(s.totalValue)
                        : s.tracker.type === 'rating'
                          ? s.entryCount > 0
                            ? `${s.avgValue}/5`
                            : '—'
                          : s.tracker.type === 'completion'
                            ? `${s.completedCount}`
                            : s.tracker.type === 'count'
                              ? `${s.totalValue} ${s.tracker.unit ?? ''}`.trim()
                              : s.entryCount}
                    </div>
                    <div className="text-[10px] text-[var(--nap-text-muted)]">
                      {s.entryCount} entr{s.entryCount === 1 ? 'y' : 'ies'} in selected range
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {tab === 'overview' && (
        <div className="space-y-3">
          {summaries.length === 0 ? (
            <section className="nap-card p-10 text-center text-xs text-[var(--nap-text-muted)]">
              Add trackers to automatically generate charts and summaries.
            </section>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {summaries.map((s) => (
                <section key={s.tracker.id} className="nap-card p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="nap-card-label">{s.tracker.label}</h3>
                    <span className="text-[11px] text-[var(--nap-text-secondary)] tabular-nums">
                      {s.entryCount} log{s.entryCount === 1 ? '' : 's'}
                    </span>
                  </div>
                  <MetricAreaChart
                    data={s.series}
                    unit={
                      s.tracker.type === 'duration' || s.tracker.type === 'session'
                        ? 'min'
                        : s.tracker.type === 'count'
                          ? s.tracker.unit ?? ''
                          : s.tracker.type === 'rating'
                            ? '/5'
                            : ''
                    }
                    emptyMessage={`Record entries for "${s.tracker.label}" to generate its trend chart automatically.`}
                    gradientId={`nap-cs-${s.tracker.id}`}
                  />
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'history' && (
        <section className="nap-card p-5 space-y-3">
          <h3 className="nap-card-label">{section.name} History</h3>
          {logs.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--nap-text-muted)]">
              No entries recorded yet for {section.name}.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.07]">
              {[...logs]
                .sort((a, b) => `${b.date}_${b.createdAt}`.localeCompare(`${a.date}_${a.createdAt}`))
                .map((l) => (
                  <div key={l.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--nap-text-main)] truncate">{l.title}</div>
                      <div className="text-[11px] text-[var(--nap-text-muted)]">
                        {l.date}
                        {l.note ? ` · ${l.note}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-semibold text-[var(--nap-accent-bright)] tabular-nums">
                        {l.durationMinutes
                          ? formatMinutesCompact(l.durationMinutes)
                          : l.kind === 'count' && l.value !== undefined
                            ? `${l.value} ${l.unit ?? ''}`.trim()
                            : l.rating
                              ? `${l.rating}/5`
                              : l.completed
                                ? 'Done'
                                : 'Logged'}
                      </span>
                      <button
                        type="button"
                        onClick={() => void removeLog(l.id)}
                        className="text-[var(--nap-text-muted)] hover:text-[#EAB4BF] cursor-pointer"
                        aria-label="Delete entry"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </section>
      )}

      {tab === 'notes' && (
        <SectionNotesPanel
          sectionId={section.id}
          sectionLabel={section.name}
          placeholder={`Notes, reflections, and references for ${section.name}...`}
        />
      )}
    </ModuleShell>
  );
}
