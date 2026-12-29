import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { PenLine } from 'lucide-react';
import { db } from '../../db/database';
import { fromDateKey } from '../../lib/dates';
import type { DailyLineLog } from '../../types/models';

interface OneLineADayCardProps {
  todayKey: string;
  entries: DailyLineLog[];
}

export function OneLineADayCard({ todayKey, entries }: OneLineADayCardProps) {
  const todayEntry = entries.find((e) => e.date === todayKey)?.text ?? '';
  const [text, setText] = useState(todayEntry);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    setText(todayEntry);
  }, [todayEntry]);

  const handleChange = async (value: string) => {
    setText(value);
    await db.dailyLines.put({
      date: todayKey,
      text: value,
      updatedAt: new Date().toISOString(),
    });
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 1200);
  };

  const recent = entries
    .filter((e) => e.date !== todayKey && e.text.trim().length > 0)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);

  return (
    <section className="nap-card flex flex-col p-4 min-h-[168px]">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="nap-card-label">
          <span className="nap-icon-badge">
            <PenLine className="h-3 w-3 stroke-[2.5]" />
          </span>
          One Line a Day
        </div>
        {savedFlag && <span className="text-[10px] text-[var(--nap-accent-bright)]">Saved</span>}
      </div>

      <input
        value={text}
        onChange={(e) => void handleChange(e.target.value)}
        placeholder="What is worth remembering about today?"
        aria-label="One line a day journal entry"
        className="nap-pill-input w-full rounded-xl px-3 py-2 text-xs placeholder:text-[#5F786B]"
      />

      <ul className="mt-3 space-y-2 flex-1 overflow-y-auto">
        {recent.length === 0 ? (
          <li className="text-xs text-[var(--nap-text-muted)]">Your daily lines will appear here.</li>
        ) : (
          recent.map((entry) => (
            <li key={entry.date} className="text-xs leading-snug text-[#B9CEC0]">
              <span className="font-semibold text-[#84A392] mr-1.5 tabular-nums">
                {format(fromDateKey(entry.date), 'EEE d')}
              </span>
              {entry.text}
            </li>
          ))
        )}
      </ul>
    </section>
  );
}
