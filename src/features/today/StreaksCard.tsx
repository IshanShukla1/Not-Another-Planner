import { useState } from 'react';
import { Flame, Plus, Trash2, X } from 'lucide-react';
import { db, createId } from '../../db/database';
import { computeStreakStats } from '../../lib/analytics';
import type { StreakLog, StreakTracker } from '../../types/models';
import { useToast } from '../../components/ui/ToastProvider';

interface StreaksCardProps {
  trackers: StreakTracker[];
  logs: StreakLog[];
  todayKey: string;
}

export function StreaksCard({ trackers, logs, todayKey }: StreaksCardProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newKind, setNewKind] = useState<'reduce' | 'build'>('reduce');
  const [newMilestone, setNewMilestone] = useState(14);
  const [historyTracker, setHistoryTracker] = useState<StreakTracker | null>(null);
  const { pushToast } = useToast();

  const activeTrackers = trackers.filter((t) => !t.archived).sort((a, b) => a.sortOrder - b.sortOrder);

  const toggleSlip = async (tracker: StreakTracker) => {
    const id = `${tracker.id}_${todayKey}`;
    const existing = logs.find((l) => l.id === id);
    if (existing?.status === 'slipped') {
      await db.streakLogs.put({
        ...existing,
        status: 'clean',
        updatedAt: new Date().toISOString(),
      });
      pushToast({ text: `Marked "${tracker.title}" clean today.`, variant: 'success' });
    } else {
      const stats = computeStreakStats(tracker, logs, todayKey);
      if (stats.bestStreak > tracker.bestStreak) {
        await db.streakTrackers.update(tracker.id, { bestStreak: stats.bestStreak });
      }
      await db.streakLogs.put({
        id,
        trackerId: tracker.id,
        date: todayKey,
        status: 'slipped',
        note: 'Logged setback',
        updatedAt: new Date().toISOString(),
      });
      pushToast({ text: `Setback recorded for "${tracker.title}". History preserved.`, variant: 'default' });
    }
  };

  const addTracker = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTitle.trim();
    if (!clean) return;
    await db.streakTrackers.add({
      id: createId('str'),
      title: clean,
      kind: newKind,
      startDate: todayKey,
      milestoneTarget: Math.max(3, newMilestone),
      bestStreak: 0,
      archived: false,
      sortOrder: activeTrackers.length,
      createdAt: new Date().toISOString(),
    });
    setNewTitle('');
    setModalOpen(false);
    pushToast({ text: `Started tracking "${clean}".`, variant: 'success' });
  };

  const deleteTracker = async (id: string) => {
    await db.streakLogs.where('trackerId').equals(id).delete();
    await db.streakTrackers.delete(id);
    setHistoryTracker(null);
    pushToast({ text: 'Streak tracker removed.', variant: 'default' });
  };

  return (
    <section className="nap-card flex flex-col p-4 min-h-[168px]">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="nap-card-label">
          <span className="nap-icon-badge">
            <Flame className="h-3 w-3 stroke-[2.5]" />
          </span>
          Streaks
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[var(--nap-text-muted)]">days since</span>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            aria-label="Add streak tracker"
            className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--nap-accent)]/35 bg-[var(--nap-accent)]/10 text-[var(--nap-accent-bright)] hover:bg-[var(--nap-accent)]/25 cursor-pointer"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>
      </div>

      <ul className="flex-1 divide-y divide-white/[0.06] space-y-1">
        {activeTrackers.length === 0 ? (
          <li className="py-6 flex flex-col items-center justify-center gap-2 text-center">
            <span className="text-xs text-[var(--nap-text-muted)]">No streaks tracked yet.</span>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--nap-accent)]/35 bg-[var(--nap-accent)]/10 px-3 py-1 text-[11px] font-semibold text-[var(--nap-accent-bright)] hover:bg-[var(--nap-accent)]/20 cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              Start a streak
            </button>
          </li>
        ) : activeTrackers.map((tracker) => {
          const stats = computeStreakStats(tracker, logs, todayKey);
          const slippedToday = stats.todayStatus === 'slipped';
          return (
            <li key={tracker.id} className="pt-2 first:pt-0">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setHistoryTracker(tracker)}
                  className="w-9 shrink-0 text-center cursor-pointer group"
                  title="View streak history"
                >
                  <div
                    className={`font-display text-3xl font-bold leading-none tabular-nums ${
                      slippedToday ? 'text-[#EAB4BF]' : 'text-[var(--nap-text-main)] group-hover:text-[var(--nap-accent-bright)]'
                    }`}
                  >
                    {stats.currentStreak}
                  </div>
                  <div className="text-[9px] text-[var(--nap-text-muted)] uppercase tracking-wider">days</div>
                </button>

                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => setHistoryTracker(tracker)}
                    className="text-left text-[13px] font-semibold text-[var(--nap-text-main)] hover:text-[var(--nap-accent-bright)] truncate block w-full cursor-pointer"
                  >
                    {tracker.title}
                  </button>
                  <div className="mt-0.5 text-[10px] text-[var(--nap-text-muted)] tabular-nums">
                    {slippedToday
                      ? 'Reset today · fresh start tomorrow'
                      : `${stats.daysToMilestone} to go to ${stats.nextMilestone}`}
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        slippedToday
                          ? 'bg-[#EAB4BF]'
                          : 'bg-gradient-to-r from-[var(--nap-accent)] to-[var(--nap-accent-soft)]'
                      }`}
                      style={{ width: `${slippedToday ? 8 : stats.progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-col items-end gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void toggleSlip(tracker)}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold border transition-colors cursor-pointer ${
                      slippedToday
                        ? 'border-[var(--nap-accent)]/40 bg-[var(--nap-accent)]/15 text-[var(--nap-accent-bright)]'
                        : 'border-white/15 bg-white/[0.04] text-[var(--nap-text-main)] hover:border-[#EAB4BF]/50 hover:text-[#EAB4BF]'
                    }`}
                  >
                    {slippedToday ? 'Clean' : 'Slipped'}
                  </button>
                  <span className="text-[9px] text-[var(--nap-text-muted)] tabular-nums">
                    best {stats.bestStreak}
                  </span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={addTracker}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[var(--nap-accent)]/25 bg-[var(--nap-bg-modal)] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold uppercase">New Streak</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-[var(--nap-text-secondary)] cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Title</label>
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., No caffeine after 2pm"
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Type</label>
                <select
                  value={newKind}
                  onChange={(e) => setNewKind(e.target.value as 'reduce' | 'build')}
                  className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm bg-[var(--nap-bg-deep)]"
                >
                  <option value="reduce">Reduce / Quit</option>
                  <option value="build">Build Habit</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Goal (days)</label>
                <input
                  type="number"
                  min={3}
                  max={365}
                  value={newMilestone}
                  onChange={(e) => setNewMilestone(Number(e.target.value))}
                  className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-xs text-[var(--nap-text-main)] cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="nap-glow-btn rounded-xl px-4 py-2 text-xs cursor-pointer">
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      {historyTracker && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setHistoryTracker(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[var(--nap-accent)]/25 bg-[var(--nap-bg-modal)] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold uppercase">{historyTracker.title}</h3>
              <button type="button" onClick={() => setHistoryTracker(null)} className="text-[var(--nap-text-secondary)] cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            {(() => {
              const s = computeStreakStats(historyTracker, logs, todayKey);
              const tLogs = logs.filter((l) => l.trackerId === historyTracker.id).sort((a, b) => b.date.localeCompare(a.date));
              return (
                <>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-white/[0.04] p-2.5">
                      <div className="font-display text-2xl font-bold text-[var(--nap-accent-bright)]">{s.currentStreak}</div>
                      <div className="text-[10px] uppercase text-[var(--nap-text-muted)]">Current</div>
                    </div>
                    <div className="rounded-xl bg-white/[0.04] p-2.5">
                      <div className="font-display text-2xl font-bold text-[var(--nap-text-main)]">{s.bestStreak}</div>
                      <div className="text-[10px] uppercase text-[var(--nap-text-muted)]">Best</div>
                    </div>
                    <div className="rounded-xl bg-white/[0.04] p-2.5">
                      <div className="font-display text-2xl font-bold text-[var(--nap-text-main)]">{s.daysSinceStart}</div>
                      <div className="text-[10px] uppercase text-[var(--nap-text-muted)]">Tracked</div>
                    </div>
                  </div>
                  <div className="text-xs text-[var(--nap-text-secondary)]">
                    Started: <span className="text-[var(--nap-text-main)]">{historyTracker.startDate}</span>
                  </div>
                  <div className="max-h-36 overflow-y-auto space-y-1">
                    {tLogs.length === 0 ? (
                      <p className="text-xs text-[var(--nap-text-muted)]">No setbacks logged yet. Clean run!</p>
                    ) : (
                      tLogs.map((log) => (
                        <div key={log.id} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-1.5 text-xs">
                          <span className="tabular-nums text-[var(--nap-text-main)]">{log.date}</span>
                          <span className={log.status === 'slipped' ? 'text-[#EAB4BF]' : 'text-[var(--nap-accent-bright)]'}>
                            {log.status === 'slipped' ? 'Slipped' : 'Clean'}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </>
              );
            })()}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => void deleteTracker(historyTracker.id)}
                className="inline-flex items-center gap-1 text-xs text-[#EAB4BF] hover:underline cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete tracker
              </button>
              <button
                type="button"
                onClick={() => setHistoryTracker(null)}
                className="rounded-xl border border-white/10 px-4 py-1.5 text-xs text-[var(--nap-text-main)] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
