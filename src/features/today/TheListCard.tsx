import { useState } from 'react';
import { ArrowUpRight, Check, ListTodo, Trash2 } from 'lucide-react';
import { db, createId } from '../../db/database';
import type { TaskItem } from '../../types/models';
import { useToast } from '../../components/ui/ToastProvider';
import { ArtCalmHorizon } from '../../components/art/Illustrations';

interface TheListCardProps {
  items: TaskItem[];
  todayKey: string;
}

export function TheListCard({ items, todayKey }: TheListCardProps) {
  const [input, setInput] = useState('');
  const { pushToast } = useToast();

  const sorted = [...items].sort((a, b) => Number(a.completed) - Number(b.completed) || a.sortOrder - b.sortOrder);
  const openCount = sorted.filter((i) => !i.completed).length;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = input.trim();
    if (!clean) return;
    await db.tasks.add({
      id: createId('tsk'),
      title: clean,
      bucket: 'list',
      priority: 'medium',
      category: 'Backlog',
      completed: false,
      sortOrder: sorted.length,
      createdAt: new Date().toISOString(),
    });
    setInput('');
  };

  const toggleItem = async (item: TaskItem) => {
    await db.tasks.update(item.id, {
      completed: !item.completed,
      completedAt: !item.completed ? new Date().toISOString() : undefined,
      date: !item.completed ? todayKey : item.date,
    });
  };

  const promoteToToday = async (item: TaskItem) => {
    await db.tasks.update(item.id, {
      bucket: 'plan',
      date: todayKey,
    });
    pushToast({ text: `Moved "${item.title}" to Today's Plan.`, variant: 'success' });
  };

  const deleteItem = async (id: string) => {
    const snapshot = await db.tasks.get(id);
    await db.tasks.delete(id);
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

  return (
    <section className="nap-card flex flex-col p-4 min-h-[168px]">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="nap-card-label">
          <span className="nap-icon-badge">
            <ListTodo className="h-3 w-3 stroke-[2.5]" />
          </span>
          The List
        </div>
        <span className="text-[11px] text-[var(--nap-text-secondary)] tabular-nums">{openCount} open</span>
      </div>

      <form onSubmit={handleAdd} className="mb-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Add a thing with no time on it"
          aria-label="Add unscheduled task"
          className="nap-pill-input w-full rounded-xl px-3 py-1.5 text-xs placeholder:text-[var(--nap-text-muted)]"
        />
      </form>

      <ul className="flex-1 space-y-0 overflow-y-auto pr-0.5">
        {sorted.length === 0 ? (
          <li className="py-5 flex flex-col items-center text-center gap-1.5">
            <ArtCalmHorizon className="w-20 h-12 opacity-85" />
            <div className="text-xs font-medium text-[var(--nap-text-secondary)]">No unscheduled tasks</div>
            <div className="text-[11px] text-[var(--nap-text-muted)]">Capture ideas with no deadline above.</div>
          </li>
        ) : (
          sorted.map((item) => (
            <li
              key={item.id}
              className="group flex items-center gap-2.5 rounded-lg px-1.5 py-1 hover:bg-white/[0.04] transition-colors"
            >
              <button
                type="button"
                aria-label={`Toggle ${item.title}`}
                onClick={() => void toggleItem(item)}
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border cursor-pointer transition-all active:scale-90 ${
                  item.completed
                    ? 'nap-check-pop border-[var(--nap-accent-bright)] bg-[var(--nap-accent)] text-[var(--nap-accent-ink)]'
                    : 'border-white/30 hover:border-[var(--nap-accent-bright)]'
                }`}
              >
                {item.completed && <Check className="h-3 w-3 stroke-[3]" />}
              </button>
              <span
                className={`flex-1 truncate text-[13px] ${
                  item.completed ? 'line-through text-[var(--nap-text-muted)]' : 'text-[var(--nap-text-main)]'
                }`}
              >
                {item.title}
              </span>
              <div className="flex items-center gap-1 opacity-60 sm:opacity-45 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
                {!item.completed && (
                  <button
                    type="button"
                    title="Move to Today's Plan"
                    aria-label={`Move ${item.title} to today`}
                    onClick={() => void promoteToToday(item)}
                    className="rounded p-0.5 text-[var(--nap-accent-bright)] hover:bg-[var(--nap-accent)]/15 cursor-pointer"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  title="Delete"
                  aria-label={`Delete ${item.title}`}
                  onClick={() => void deleteItem(item.id)}
                  className="rounded p-0.5 text-[var(--nap-text-muted)] hover:text-[#EAB4BF] cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </li>
          ))
        )}
      </ul>
    </section>
  );
}
