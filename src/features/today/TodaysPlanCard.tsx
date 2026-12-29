import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { db, createId } from '../../db/database';
import { parseQuickText } from '../../lib/nlpParser';
import { formatMinutesInput, formatTimeString, parseTimeInput } from '../../lib/dates';
import type { TaskItem, TaskPriority, TimeFormat } from '../../types/models';
import { useToast } from '../../components/ui/ToastProvider';

interface TodaysPlanCardProps {
  tasks: TaskItem[];
  upcomingBoardTasks?: TaskItem[];
  todayKey: string;
  timeFormat: TimeFormat;
}

function getBucketLabel(time?: string): 'MORNING' | 'AFTERNOON' | 'EVENING' {
  if (!time) return 'MORNING';
  const mins = parseTimeInput(time);
  if (mins < 12 * 60) return 'MORNING';
  if (mins < 17 * 60) return 'AFTERNOON';
  return 'EVENING';
}

export function TodaysPlanCard({ tasks, upcomingBoardTasks = [], todayKey, timeFormat }: TodaysPlanCardProps) {
  const [input, setInput] = useState('');
  const [editing, setEditing] = useState<TaskItem | null>(null);
  const { pushToast } = useToast();

  const sorted = [...tasks].sort((a, b) => {
    if (a.time && b.time) return parseTimeInput(a.time) - parseTimeInput(b.time);
    if (a.time) return -1;
    if (b.time) return 1;
    return a.sortOrder - b.sortOrder;
  });

  const doneCount = sorted.filter((t) => t.completed).length;

  const grouped: Array<{ label: 'MORNING' | 'AFTERNOON' | 'EVENING'; items: TaskItem[] }> = (
    [
      { label: 'MORNING' as const, items: sorted.filter((t) => getBucketLabel(t.time) === 'MORNING') },
      { label: 'AFTERNOON' as const, items: sorted.filter((t) => getBucketLabel(t.time) === 'AFTERNOON') },
      { label: 'EVENING' as const, items: sorted.filter((t) => getBucketLabel(t.time) === 'EVENING') },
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
    await db.tasks.delete(id);
    if (editing?.id === id) setEditing(null);
    pushToast({ text: 'Task removed.', variant: 'default' });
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
          {doneCount} of {sorted.length}
        </span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto pr-0.5">
        {grouped.length === 0 ? (
          <div className="flex h-28 flex-col items-center justify-center rounded-xl border border-dashed border-white/10 text-center px-4 gap-1">
            <p className="text-xs font-medium text-[var(--nap-text-secondary)]">No tasks scheduled for today</p>
            <p className="text-[11px] text-[var(--nap-text-muted)]">Add your first task below — task-based, no fixed hours required.</p>
          </div>
        ) : (
          grouped.map((group) => (
            <div key={group.label}>
              <div className="mb-1.5 text-[10px] font-bold tracking-[0.14em] text-[#7A9687]">
                {group.label}
              </div>
              <ul className="space-y-1">
                {group.items.map((task) => (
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
                          task.completed ? 'line-through text-[#6E897B]' : 'text-[var(--nap-text-main)]'
                        }`}
                      >
                        {task.title}
                      </div>
                      {(task.description || task.priority === 'high') && (
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#7B9788]">
                          {task.priority === 'high' && (
                            <span className="h-1.5 w-1.5 rounded-full bg-[var(--nap-accent-bright)]" title="High priority" />
                          )}
                          <span className="truncate">{task.description || task.category}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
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
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all cursor-pointer ${
                        task.completed
                          ? 'border-[var(--nap-accent-bright)] bg-[var(--nap-accent)] text-[var(--nap-accent-ink)] shadow-[0_0_10px_rgba(var(--nap-accent-rgb),0.5)]'
                          : 'border-[#8AA797]/55 hover:border-[var(--nap-accent-bright)]'
                      }`}
                    >
                      {task.completed && <Check className="h-3 w-3 stroke-[3]" />}
                    </button>
                  </li>
                ))}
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
          className="nap-pill-input w-full rounded-xl px-3.5 py-2 text-xs placeholder:text-[#60796C]"
        />
      </form>

      {/* Edit Task Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={saveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[var(--nap-accent)]/25 bg-[var(--nap-bg-modal)] p-5 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold uppercase tracking-wide">Edit Task</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1 text-[var(--nap-text-secondary)] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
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
        </div>
      )}
    </section>
  );
}
