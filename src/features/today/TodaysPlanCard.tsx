import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  Clock,
  Pencil,
  Trash2,
} from 'lucide-react';
import { db, createId } from '../../db/database';
import { filterLegacyMirroredTasks } from '../../lib/analytics';
import { parseQuickText } from '../../lib/nlpParser';
import { formatMinutes, formatMinutesInput, formatTimeString, parseTimeInput } from '../../lib/dates';
import type { CalendarEvent, TaskItem, TaskPriority, TimeFormat } from '../../types/models';
import { useToast } from '../../components/ui/ToastProvider';
import { ModalDialog } from '../../components/ui/ModalDialog';
import { ArtCalmHorizon } from '../../components/art/Illustrations';

interface TodaysPlanCardProps {
  tasks: TaskItem[];
  todayEvents?: CalendarEvent[];
  upcomingBoardTasks?: TaskItem[];
  todayKey: string;
  timeFormat: TimeFormat;
}

export function TodaysPlanCard({
  tasks,
  todayEvents = [],
  upcomingBoardTasks = [],
  todayKey,
  timeFormat,
}: TodaysPlanCardProps) {
  const [input, setInput] = useState('');
  const [editing, setEditing] = useState<TaskItem | null>(null);
  const { pushToast } = useToast();

  // Deduplicate legacy mirrored tasks when an identical calendar event already exists for today
  const visibleTasks = filterLegacyMirroredTasks(tasks, todayEvents);

  const sorted = [...visibleTasks].sort((a, b) => {
    if (a.time && b.time) return parseTimeInput(a.time) - parseTimeInput(b.time);
    if (a.time) return -1;
    if (b.time) return 1;
    return a.sortOrder - b.sortOrder;
  });

  type UnifiedEntry =
    | { kind: 'task'; sortMins: number; task: TaskItem }
    | { kind: 'event'; sortMins: number; event: CalendarEvent };

  const unifiedEntries: UnifiedEntry[] = [
    ...sorted.map((task) => ({
      kind: 'task' as const,
      sortMins: task.time ? parseTimeInput(task.time) : 0,
      task,
    })),
    ...todayEvents
      .filter((e) => !e.allDay)
      .map((event) => ({
        kind: 'event' as const,
        sortMins: event.startMinutes,
        event,
      })),
  ].sort((a, b) => a.sortMins - b.sortMins);

  const doneCount =
    sorted.filter((t) => t.completed).length +
    todayEvents.filter((e) => !e.allDay && e.completed).length;
  const totalCount = unifiedEntries.length;

  const bucketOfMins = (mins: number): 'MORNING' | 'AFTERNOON' | 'EVENING' => {
    if (mins < 12 * 60) return 'MORNING';
    if (mins < 17 * 60) return 'AFTERNOON';
    return 'EVENING';
  };

  const grouped: Array<{ label: 'MORNING' | 'AFTERNOON' | 'EVENING'; items: UnifiedEntry[] }> = (
    [
      { label: 'MORNING' as const, items: unifiedEntries.filter((e) => bucketOfMins(e.sortMins) === 'MORNING') },
      { label: 'AFTERNOON' as const, items: unifiedEntries.filter((e) => bucketOfMins(e.sortMins) === 'AFTERNOON') },
      { label: 'EVENING' as const, items: unifiedEntries.filter((e) => bucketOfMins(e.sortMins) === 'EVENING') },
    ]
  ).filter((g) => g.items.length > 0);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = input.trim();
    if (!clean) return;
    const parsed = parseQuickText(clean, todayKey);
    await db.tasks.add({
      id: createId('tsk'),
      title: parsed.title,
      description: parsed.durationMinutes ? `${parsed.durationMinutes} min` : undefined,
      bucket: 'plan',
      date: todayKey,
      time: parsed.startMinutes !== undefined ? formatMinutesInput(parsed.startMinutes) : undefined,
      durationMinutes: parsed.durationMinutes ?? 30,
      priority: 'medium',
      category: 'Plan',
      completed: false,
      sortOrder: sorted.length,
      createdAt: new Date().toISOString(),
    });
    setInput('');
    pushToast({ text: `Added "${parsed.title}" to today's plan.`, variant: 'success' });
  };

  const toggleTask = async (task: TaskItem) => {
    await db.tasks.update(task.id, {
      completed: !task.completed,
      completedAt: !task.completed ? new Date().toISOString() : undefined,
    });
  };

  const moveOrder = async (task: TaskItem, delta: number) => {
    const idx = sorted.findIndex((t) => t.id === task.id);
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;
    const other = sorted[targetIdx];
    await db.tasks.update(task.id, { sortOrder: other.sortOrder });
    await db.tasks.update(other.id, { sortOrder: task.sortOrder });
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) return;
    await db.tasks.put({
      ...editing,
      title: editing.title.trim(),
    });
    setEditing(null);
    pushToast({ text: 'Task updated.', variant: 'success' });
  };

  const deleteTask = async (id: string) => {
    const snapshot = await db.tasks.get(id);
    await db.tasks.delete(id);
    if (editing?.id === id) setEditing(null);
    if (snapshot) {
      pushToast({
        text: `Deleted "${snapshot.title}".`,
        variant: 'undo',
        onUndo: async () => {
          await db.tasks.put(snapshot);
        },
      });
    }
  };

  const toggleEvent = async (ev: CalendarEvent) => {
    await db.calendarEvents.update(ev.id, {
      completed: !ev.completed,
      updatedAt: new Date().toISOString(),
    });
  };

  const deleteEvent = async (ev: CalendarEvent) => {
    await db.calendarEvents.delete(ev.id);
    pushToast({
      text: `Deleted event "${ev.title}".`,
      variant: 'undo',
      onUndo: async () => {
        await db.calendarEvents.put(ev);
      },
    });
  };

  return (
    <section className="nap-card flex flex-col p-4 h-full min-h-[340px]">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="nap-card-label">
          <span className="nap-icon-badge">
            <Clock className="h-3 w-3 stroke-[2.5]" />
          </span>
          Today&apos;s Plan
        </div>
        <span className="text-[11px] font-medium text-[var(--nap-text-secondary)] tabular-nums">
          {doneCount} of {totalCount}
        </span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto pr-0.5">
        {grouped.length === 0 ? (
          <div className="flex py-6 flex-col items-center justify-center rounded-xl border border-dashed border-white/10 text-center px-4 gap-1.5">
            <ArtCalmHorizon className="w-24 h-14 opacity-90" />
            <p className="text-xs font-medium text-[var(--nap-text-secondary)]">No tasks or events scheduled today</p>
            <p className="text-[11px] text-[var(--nap-text-muted)]">Add your first task below — task-based, no fixed hours required.</p>
          </div>
        ) : (
          grouped.map((group) => (
            <div key={group.label}>
              <div className="mb-1.5 text-[11px] font-bold tracking-[0.12em] text-[var(--nap-text-muted)]">
                {group.label}
              </div>
              <ul className="space-y-1">
                {group.items.map((entry) => {
                  if (entry.kind === 'event') {
                    const ev = entry.event;
                    return (
                      <li
                        key={`ev_${ev.id}`}
                        className="group flex items-start gap-2.5 rounded-xl px-2 py-2 hover:bg-white/[0.04] transition-colors"
                      >
                        <span className="w-[54px] shrink-0 pt-0.5 text-[11px] font-medium text-[var(--nap-text-secondary)] tabular-nums">
                          {formatMinutes(ev.startMinutes, timeFormat)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-[13px] font-semibold leading-snug ${
                              ev.completed ? 'line-through text-[var(--nap-text-muted)]' : 'text-[var(--nap-text-main)]'
                            }`}
                          >
                            {ev.title}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--nap-text-muted)]">
                            <Calendar className="h-3 w-3 shrink-0 text-[var(--nap-accent-bright)]/75" />
                            <span className="truncate">
                              {ev.durationMinutes} min{ev.repeatDays.length ? ' · repeats' : ''}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => void deleteEvent(ev)}
                          aria-label={`Delete event ${ev.title}`}
                          className="opacity-55 sm:opacity-45 sm:group-hover:opacity-100 sm:focus-within:opacity-100 rounded p-1 text-[var(--nap-text-muted)] hover:text-[#EAB4BF] cursor-pointer transition-opacity"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>

                        <button
                          type="button"
                          aria-label={`Toggle event ${ev.title}`}
                          onClick={() => void toggleEvent(ev)}
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all active:scale-90 cursor-pointer ${
                            ev.completed
                              ? 'nap-check-pop border-[var(--nap-accent-bright)] bg-[var(--nap-accent)] text-[var(--nap-accent-ink)] shadow-[0_0_10px_rgba(var(--nap-accent-rgb),0.5)]'
                              : 'border-white/30 hover:border-[var(--nap-accent-bright)]'
                          }`}
                        >
                          {ev.completed && <Check className="h-3 w-3 stroke-[3]" />}
                        </button>
                      </li>
                    );
                  }

                  const task = entry.task;
                  return (
                  <li
                    key={task.id}
                    className="group flex items-start gap-2.5 rounded-xl px-2 py-2 hover:bg-white/[0.04] transition-colors"
                  >
                    <span className="w-[54px] shrink-0 pt-0.5 text-[11px] font-medium text-[var(--nap-text-secondary)] tabular-nums">
                      {task.time ? formatTimeString(task.time, timeFormat) : 'Anytime'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-[13px] font-semibold leading-snug ${
                          task.completed ? 'line-through text-[var(--nap-text-muted)]' : 'text-[var(--nap-text-main)]'
                        }`}
                      >
                        {task.title}
                      </div>
                      {(task.description || task.priority === 'high') && (
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--nap-text-muted)]">
                          {task.priority === 'high' && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[var(--nap-accent-bright)]" title="High priority" />
                          )}
                          <span className="truncate">{task.description || task.category}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1 opacity-55 sm:opacity-45 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => void moveOrder(task, -1)}
                        aria-label="Move task up"
                        className="rounded p-1 text-[var(--nap-text-muted)] hover:text-[var(--nap-text-main)] cursor-pointer"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void moveOrder(task, 1)}
                        aria-label="Move task down"
                        className="rounded p-1 text-[var(--nap-text-muted)] hover:text-[var(--nap-text-main)] cursor-pointer"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(task)}
                        aria-label={`Edit ${task.title}`}
                        className="rounded p-1 text-[var(--nap-text-muted)] hover:text-[var(--nap-accent-bright)] cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    </div>

                    <button
                      type="button"
                      aria-label={`Toggle ${task.title}`}
                      onClick={() => void toggleTask(task)}
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all active:scale-90 cursor-pointer ${
                        task.completed
                          ? 'nap-check-pop border-[var(--nap-accent-bright)] bg-[var(--nap-accent)] text-[var(--nap-accent-ink)] shadow-[0_0_10px_rgba(var(--nap-accent-rgb),0.5)]'
                          : 'border-white/30 hover:border-[var(--nap-accent-bright)]'
                      }`}
                    >
                      {task.completed && <Check className="h-3 w-3 stroke-[3]" />}
                    </button>
                  </li>
                );
                })}
              </ul>
            </div>
          ))
        )}

        {upcomingBoardTasks.length > 0 && (
          <div className="pt-2 border-t border-white/[0.08]">
            <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold tracking-[0.12em] text-[var(--nap-text-secondary)] uppercase">
              <span>Board Mode · Starts 1 Jan</span>
              <span className="font-normal text-[var(--nap-text-muted)]">1 Jan – 9 Mar</span>
            </div>
            <ul className="space-y-1">
              {upcomingBoardTasks.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[var(--nap-text-main)] truncate">{t.title}</div>
                    <div className="text-[10px] text-[var(--nap-text-muted)] truncate">
                      {t.recurrencePattern === 'daily' ? 'Every day' : t.recurrencePattern === 'alternate' ? 'Alternate days (user chooses subject)' : 'Weekly'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditing(t)}
                    aria-label={`Edit ${t.title}`}
                    className="rounded p-1 text-[var(--nap-text-muted)] hover:text-white cursor-pointer shrink-0"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <form onSubmit={handleAdd} className="mt-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Add to today: lunch with Sam 1pm"
          aria-label="Add task to today's plan"
          className="nap-pill-input w-full rounded-xl px-3.5 py-2 text-xs placeholder:text-[var(--nap-text-muted)]"
        />
      </form>

      {/* Edit Task Modal (accessible Radix focus-trapped dialog) */}
      <ModalDialog
        open={Boolean(editing)}
        onOpenChange={(next) => {
          if (!next) setEditing(null);
        }}
        title="Edit Task"
      >
        {editing && (
          <form onSubmit={saveEdit} className="space-y-3">
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Title</label>
              <input
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Notes / subtitle</label>
              <input
                value={editing.description ?? ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Date</label>
                <input
                  type="date"
                  value={editing.date ?? todayKey}
                  onChange={(e) => setEditing({ ...editing, date: e.target.value })}
                  className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Time</label>
                <input
                  type="time"
                  value={editing.time ?? ''}
                  onChange={(e) => setEditing({ ...editing, time: e.target.value || undefined })}
                  className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Priority</label>
                <select
                  value={editing.priority}
                  onChange={(e) => setEditing({ ...editing, priority: e.target.value as TaskPriority })}
                  className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm bg-[var(--nap-bg-deep)]"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Category</label>
                <input
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => void deleteTask(editing.id)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-[#EAB4BF] hover:bg-[#EAB4BF]/10 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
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
        )}
      </ModalDialog>
    </section>
  );
}
