import { useState } from 'react';
import { Check } from 'lucide-react';
import { db } from '../../db/database';
import { computeGoalProgress } from '../../lib/analytics';
import type { AnnualGoal } from '../../types/models';

interface WordOfYearCardProps {
  year: number;
  word: string;
  featuredGoal?: AnnualGoal;
  onOpenYear: () => void;
}

export function WordOfYearCard({ year, word, featuredGoal, onOpenYear }: WordOfYearCardProps) {
  const [editingWord, setEditingWord] = useState(false);
  const [draft, setDraft] = useState(word);

  const commitWord = async () => {
    setEditingWord(false);
    const clean = draft.trim().toUpperCase();
    if (!clean) {
      setDraft(word);
      return;
    }
    await db.settings.update('default', {
      wordOfTheYear: clean,
      updatedAt: new Date().toISOString(),
    });
  };

  const nextMilestone = featuredGoal?.milestones.find((m) => !m.completed) ?? featuredGoal?.milestones[0];

  const toggleMilestone = async () => {
    if (!featuredGoal || !nextMilestone) return;
    const nextMilestones = featuredGoal.milestones.map((m) =>
      m.id === nextMilestone.id ? { ...m, completed: !m.completed } : m
    );
    const updatedGoal = { ...featuredGoal, milestones: nextMilestones };
    await db.annualGoals.update(featuredGoal.id, {
      milestones: nextMilestones,
      progress: computeGoalProgress(updatedGoal),
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <section className="nap-card-hero flex flex-col justify-between p-4 min-h-[168px]">
      <div>
        <button
          type="button"
          onClick={onOpenYear}
          className="text-[11px] font-bold tracking-[0.14em] text-[#D8F6DF]/85 hover:text-white cursor-pointer"
        >
          {year}
        </button>

        {editingWord ? (
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => void commitWord()}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void commitWord();
              if (e.key === 'Escape') {
                setDraft(word);
                setEditingWord(false);
              }
            }}
            className="mt-1 w-full rounded-lg bg-black/25 px-2 py-0.5 font-display text-4xl font-extrabold uppercase tracking-wider text-white outline-none"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraft(word);
              setEditingWord(true);
            }}
            title="Click to set your word of the year"
            className="mt-0.5 block text-left font-display text-[36px] sm:text-[42px] font-extrabold leading-[0.92] uppercase tracking-[0.03em] text-[var(--nap-root-grad-a)] drop-shadow-[0_2px_16px_rgba(255,255,255,0.22)] cursor-pointer"
          >
            {word || 'SET WORD'}
          </button>
        )}
      </div>

      {featuredGoal ? (
        <div className="mt-3 pt-2 border-t border-white/15">
          <button
            type="button"
            onClick={onOpenYear}
            className="text-xs font-semibold text-[#EAF8EE] hover:underline text-left block truncate w-full cursor-pointer"
          >
            {featuredGoal.title}
          </button>
          {nextMilestone && (
            <button
              type="button"
              onClick={() => void toggleMilestone()}
              className="mt-1.5 flex items-center gap-2 text-left text-[11px] text-[#D3F0DB] hover:text-white cursor-pointer"
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                  nextMilestone.completed
                    ? 'border-white bg-white text-[#072617]'
                    : 'border-white/60 bg-transparent'
                }`}
              >
                {nextMilestone.completed && <Check className="h-2.5 w-2.5 stroke-[3]" />}
              </span>
              <span className={nextMilestone.completed ? 'line-through opacity-80 truncate' : 'truncate'}>
                {nextMilestone.title}
              </span>
            </button>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={onOpenYear}
          className="mt-3 text-left text-xs text-[#D3F0DB] hover:text-white cursor-pointer"
        >
          Set your {year} anchor goal →
        </button>
      )}
    </section>
  );
}
