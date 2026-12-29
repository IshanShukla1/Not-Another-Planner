import { useState } from 'react';
import { Archive, Check, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { db, createId } from '../../db/database';
import { getHabitStreak, getWeeklyHabitCount } from '../../lib/analytics';
import { getLastNDays } from '../../lib/dates';
import type { Habit, HabitCompletion } from '../../types/models';
import { useToast } from '../../components/ui/ToastProvider';

interface HabitsCardProps {
  habits: Habit[];
  completions: HabitCompletion[];
  todayKey: string;
  weekKeys?: string[];
}

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function HabitsCard({ habits, completions, todayKey, weekKeys }: HabitsCardProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [reminderTime, setReminderTime] = useState('');
  const [recurrenceDays, setRecurrenceDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const { pushToast } = useToast();

  const activeHabits = habits.filter((h) => !h.archived).sort((a, b) => a.sortOrder - b.sortOrder);
  const last7 = getLastNDays(todayKey, 7);
  const doneToday = activeHabits.filter((h) =>
    completions.some((c) => c.habitId === h.id && c.date === todayKey && c.completed)
  ).length;

  const isCompletedOn = (habitId: string, dk: string) =>
    completions.some((c) => c.habitId === habitId && c.date === dk && c.completed);

  const toggleCompletion = async (habitId: string, dk: string) => {
    const id = `${habitId}_${dk}`;
    const existing = await db.habitCompletions.get(id);
    if (existing?.completed) {
      await db.habitCompletions.put({
        ...existing,
        completed: false,
        completedAt: new Date().toISOString(),
      });
    } else {
      await db.habitCompletions.put({
        id,
        habitId,
        date: dk,
        completed: true,
        completedAt: new Date().toISOString(),
      });
    }
  };

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setReminderTime('');
    setRecurrenceDays([0, 1, 2, 3, 4, 5, 6]);
    setModalOpen(true);
  };

  const openEdit = (h: Habit) => {
    setEditing(h);
    setTitle(h.title);
    setDescription(h.description ?? '');
    setReminderTime(h.reminderTime ?? '');
    setRecurrenceDays(h.recurrenceDays.length ? h.recurrenceDays : [0, 1, 2, 3, 4, 5, 6]);
    setModalOpen(true);
  };

  const saveHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    if (editing) {
      await db.habits.update(editing.id, {
        title: clean,
        description: description.trim() || undefined,
        reminderTime: reminderTime || undefined,
        recurrenceDays: recurrenceDays.length ? recurrenceDays : [0, 1, 2, 3, 4, 5, 6],
      });
      pushToast({ text: 'Habit updated.', variant: 'success' });
    } else {
      await db.habits.add({
        id: createId('hab'),
        title: clean,
        description: description.trim() || undefined,
        reminderTime: reminderTime || undefined,
        recurrenceDays: recurrenceDays.length ? recurrenceDays : [0, 1, 2, 3, 4, 5, 6],
        archived: false,
        sortOrder: activeHabits.length,
        createdAt: new Date().toISOString(),
      });
      pushToast({ text: `Created habit "${clean}".`, variant: 'success' });
    }
    setModalOpen(false);
  };

  const archiveHabit = async (id: string) => {
    await db.habits.update(id, { archived: true });
    setModalOpen(false);
    pushToast({ text: 'Habit archived.', variant: 'default' });
  };

  const deleteHabit = async (id: string) => {
    await db.habitCompletions.where('habitId').equals(id).delete();
    await db.habits.delete(id);
    setModalOpen(false);
    pushToast({ text: 'Habit deleted.', variant: 'default' });
  };

  const toggleDay = (d: number) => {
    setRecurrenceDays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort((a, b) => a - b)
    );
  };

  return (
    <section className="nap-card flex flex-col p-4 min-h-[186px]">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="nap-card-label">
          <span className="nap-icon-badge">
            <RefreshCw className="h-3 w-3 stroke-[2.5]" />
          </span>
          Habits
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium text-[var(--nap-text-secondary)] tabular-nums">
            {doneToday}/{activeHabits.length} today
          </span>
          <button
            type="button"
            onClick={openCreate}
            aria-label="Add habit"
            title="Add habit"
            className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--nap-accent)]/35 bg-[var(--nap-accent)]/10 text-[var(--nap-accent-bright)] hover:bg-[var(--nap-accent)]/25 cursor-pointer transition-colors"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>
      </div>

      <ul className="flex-1 divide-y divide-white/[0.06]">
        {activeHabits.length === 0 ? (
          <li className="py-8 flex flex-col items-center justify-center gap-2 text-center">
            <span className="text-xs text-[var(--nap-text-muted)]">No habits yet.</span>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--nap-accent)]/35 bg-[var(--nap-accent)]/10 px-3 py-1 text-[11px] font-semibold text-[var(--nap-accent-bright)] hover:bg-[var(--nap-accent)]/20 cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              Create your first habit
            </button>
          </li>
        ) : (
          activeHabits.map((habit) => {
            const done = isCompletedOn(habit.id, todayKey);
            const streak = habit.nonPunitive ? 0 : getHabitStreak(habit.id, completions, todayKey);
            const weeklyDone =
              habit.weeklyTarget && weekKeys
                ? getWeeklyHabitCount(habit.id, completions, weekKeys)
                : null;
            return (
              <li key={habit.id} className="group flex items-center gap-3 py-2">
                <button
                  type="button"
                  aria-label={`Toggle habit ${habit.title}`}
                  onClick={() => void toggleCompletion(habit.id, todayKey)}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all cursor-pointer ${
                    done
                      ? 'border-[var(--nap-accent-bright)] bg-[var(--nap-accent)] text-[var(--nap-accent-ink)] shadow-[0_0_12px_rgba(var(--nap-accent-rgb),0.65)]'
                      : 'border-[#8AA797]/55 hover:border-[var(--nap-accent-bright)]'
                  }`}
                >
                  {done && <Check className="h-3 w-3 stroke-[3]" />}
                </button>

                <button
                  type="button"
                  onClick={() => openEdit(habit)}
                  className={`min-w-0 flex-1 text-left text-[13px] font-medium truncate cursor-pointer transition-colors ${
                    done ? 'text-[var(--nap-accent-bright)]' : 'text-[var(--nap-text-main)] hover:text-[var(--nap-accent-bright)]'
                  }`}
                >
                  {habit.title}
                </button>

                {weeklyDone !== null && habit.weeklyTarget && (
                  <span className="rounded-full border border-white/12 bg-white/[0.05] px-2 py-0.5 text-[10px] font-semibold text-[var(--nap-text-main)] tabular-nums shrink-0">
                    {weeklyDone}/{habit.weeklyTarget} wk
                  </span>
                )}
                {habit.nonPunitive && (
                  <span className="hidden sm:inline rounded-full bg-white/[0.04] px-1.5 py-0.5 text-[9px] text-[var(--nap-text-muted)] shrink-0">
                    flexible
                  </span>
                )}

                {/* 7-day dot strip matching reference video */}
                <div className="flex items-center gap-1 shrink-0" aria-label="Last 7 days">
                  {last7.map((dk) => {
                    const isToday = dk === todayKey;
                    const completedDay = isCompletedOn(habit.id, dk);
                    return (
                      <button
                        key={dk}
                        type="button"
                        title={`${habit.title} (${dk}): ${completedDay ? 'done' : 'missed'}`}
                        onClick={() => void toggleCompletion(habit.id, dk)}
                        className={`rounded-full transition-all cursor-pointer ${
                          isToday
                            ? completedDay
                              ? 'h-2.5 w-2.5 bg-[#F0FFF3] ring-2 ring-[var(--nap-accent)] shadow-[0_0_8px_rgba(var(--nap-accent-rgb),0.8)]'
                              : 'h-2.5 w-2.5 border border-[#C6E4CE]/85 bg-transparent hover:border-[var(--nap-accent-bright)]'
                            : completedDay
                              ? 'h-1.5 w-1.5 bg-[var(--nap-accent-bright)]'
                              : 'h-1.5 w-1.5 bg-[#466052]/65 hover:bg-[#6E937E]'
                        }`}
                      />
                    );
                  })}
                </div>

                <span className="w-7 text-right text-[11px] font-medium text-[var(--nap-text-secondary)] tabular-nums shrink-0">
                  {streak > 0 ? `${streak}d` : ''}
                </span>

                <button
                  type="button"
                  onClick={() => openEdit(habit)}
                  aria-label={`Edit ${habit.title}`}
                  className="opacity-0 group-hover:opacity-100 rounded p-1 text-[var(--nap-text-muted)] hover:text-[var(--nap-accent-bright)] cursor-pointer transition-opacity hidden sm:inline-flex"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              </li>
            );
          })
        )}
      </ul>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={saveHabit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[var(--nap-accent)]/25 bg-[var(--nap-bg-modal)] p-5 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold uppercase tracking-wide">
                {editing ? 'Edit Habit' : 'New Habit'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-[var(--nap-text-secondary)] hover:text-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Name</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Meditate for 10 minutes"
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Description</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional note or cue"
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Reminder time</label>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Days</label>
              <div className="mt-1.5 flex gap-1.5">
                {DAY_LABELS.map((lbl, idx) => {
                  const active = recurrenceDays.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleDay(idx)}
                      className={`h-8 w-8 rounded-full text-xs font-bold cursor-pointer transition-all ${
                        active
                          ? 'bg-[var(--nap-accent-soft)] text-[var(--nap-bg-canvas)] shadow-[0_0_12px_rgba(var(--nap-accent-rgb),0.5)]'
                          : 'border border-white/15 bg-white/5 text-[var(--nap-text-secondary)]'
                      }`}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="flex items-center justify-between pt-2">
              {editing ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void archiveHabit(editing.id)}
                    className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs text-[var(--nap-text-secondary)] hover:bg-white/5 cursor-pointer"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    Archive
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteHabit(editing.id)}
                    className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs text-[#EAB4BF] hover:bg-[#EAB4BF]/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-white/10 px-4 py-2 text-xs font-medium text-[var(--nap-text-main)] cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="nap-glow-btn rounded-xl px-4 py-2 text-xs cursor-pointer">
                  Save
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
