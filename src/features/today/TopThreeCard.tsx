import { useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { db, createId } from '../../db/database';
import type { TaskItem } from '../../types/models';

interface TopThreeCardProps {
  items: TaskItem[];
  todayKey: string;
}

const PLACEHOLDERS = ['The one thing', 'Then this', 'And this'];

export function TopThreeCard({ items, todayKey }: TopThreeCardProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  const slots = [0, 1, 2].map((idx) => items[idx] ?? null);
  const doneCount = items.slice(0, 3).filter((t) => t.completed).length;

  const toggleSlot = async (slot: TaskItem | null, idx: number) => {
    if (slot) {
      await db.tasks.update(slot.id, {
        completed: !slot.completed,
        completedAt: !slot.completed ? new Date().toISOString() : undefined,
      });
    } else {
      await db.tasks.add({
        id: createId('tsk'),
        title: PLACEHOLDERS[idx],
        bucket: 'top3',
        date: todayKey,
        priority: idx === 0 ? 'high' : idx === 1 ? 'medium' : 'low',
        category: 'Focus',
        completed: true,
        completedAt: new Date().toISOString(),
        sortOrder: idx,
        createdAt: new Date().toISOString(),
      });
    }
  };

  const commitTitle = async (slot: TaskItem | null, idx: number) => {
    const clean = draft.trim();
    setEditingId(null);
    if (!clean) return;
    if (slot) {
      await db.tasks.update(slot.id, { title: clean });
    } else {
      await db.tasks.add({
        id: createId('tsk'),
        title: clean,
        bucket: 'top3',
        date: todayKey,
        priority: idx === 0 ? 'high' : idx === 1 ? 'medium' : 'low',
        category: 'Focus',
        completed: false,
        sortOrder: idx,
        createdAt: new Date().toISOString(),
      });
    }
  };

  return (
    <section className="nap-card flex flex-col p-4 min-h-[172px]">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="nap-card-label">
          <span className="nap-icon-badge">
            <Sparkles className="h-3 w-3" />
          </span>
          Top 3
        </div>
        <span className="text-[11px] font-medium text-[var(--nap-text-muted)] tabular-nums">{doneCount}/3</span>
      </div>

      <ul className="flex flex-1 flex-col justify-center divide-y divide-white/[0.06]">
        {slots.map((slot, idx) => {
          const id = slot?.id ?? `empty_${idx}`;
          const isEditing = editingId === id;
          return (
            <li key={id} className="flex items-center gap-3 py-2.5 first:pt-1 last:pb-1">
              <button
                type="button"
                aria-label={`Toggle ${slot?.title ?? PLACEHOLDERS[idx]}`}
                onClick={() => void toggleSlot(slot, idx)}
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all cursor-pointer ${
                  slot?.completed
                    ? 'border-[var(--nap-accent-bright)] bg-[var(--nap-accent)] text-[var(--nap-accent-ink)] shadow-[0_0_10px_rgba(var(--nap-accent-rgb),0.5)]'
                    : 'border-[#8AA797]/55 hover:border-[var(--nap-accent-bright)]'
                }`}
              >
                {slot?.completed && <Check className="h-3 w-3 stroke-[3]" />}
              </button>

              {isEditing ? (
                <input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={() => void commitTitle(slot, idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void commitTitle(slot, idx);
                    if (e.key === 'Escape') setEditingId(null);
                  }}
                  className="nap-pill-input w-full rounded-lg px-2 py-0.5 text-[13px]"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(id);
                    setDraft(slot?.title ?? '');
                  }}
                  className={`flex-1 text-left text-[13px] truncate cursor-pointer transition-colors ${
                    slot?.completed
                      ? 'text-[#6D8779] line-through'
                      : slot
                        ? 'text-[var(--nap-text-main)] hover:text-[var(--nap-accent-bright)]'
                        : 'text-[#6D8779] hover:text-[var(--nap-text-secondary)]'
                  }`}
                >
                  {slot?.title ?? PLACEHOLDERS[idx]}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
