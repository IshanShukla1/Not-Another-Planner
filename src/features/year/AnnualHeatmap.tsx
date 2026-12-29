import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import type { DayActivitySummary } from '../../lib/analytics';
import { fromDateKey, getDayOfWeek, getTodayKey } from '../../lib/dates';

interface AnnualHeatmapProps {
  year: number;
  days: DayActivitySummary[];
  loggedDaysCount: number;
  onSelectDay: (day: DayActivitySummary) => void;
  onChangeYear?: (year: number) => void;
}

const LEVEL_STYLES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-[var(--nap-hm-0)] hover:brightness-125',
  1: 'bg-[var(--nap-hm-1)] hover:brightness-125',
  2: 'bg-[var(--nap-hm-2)] hover:brightness-125',
  3: 'bg-[var(--nap-hm-3)] shadow-[0_0_8px_rgba(var(--nap-accent-rgb),0.45)]',
  4: 'bg-[var(--nap-hm-4)] shadow-[0_0_12px_rgba(var(--nap-accent-rgb),0.72)]',
};

export function AnnualHeatmap({ year, days, loggedDaysCount, onSelectDay, onChangeYear }: AnnualHeatmapProps) {
  const todayKey = getTodayKey();
  const [hovered, setHovered] = useState<DayActivitySummary | null>(null);

  // Build week columns (7 rows, Mon=0..Sun=6)
  const columns = useMemo(() => {
    const firstDow = days.length > 0 ? (getDayOfWeek(days[0].date) + 6) % 7 : 0; // Mon=0
    const padded: Array<DayActivitySummary | null> = [
      ...Array.from({ length: firstDow }, () => null),
      ...days,
    ];
    const cols: Array<Array<DayActivitySummary | null>> = [];
    for (let i = 0; i < padded.length; i += 7) {
      const slice = padded.slice(i, i + 7);
      while (slice.length < 7) slice.push(null);
      cols.push(slice);
    }
    return cols;
  }, [days]);

  const monthLabels = useMemo(() => {
    const labels: Array<{ colIndex: number; label: string }> = [];
    let lastMonth = -1;
    columns.forEach((col, colIdx) => {
      const firstReal = col.find(Boolean);
      if (!firstReal) return;
      const m = fromDateKey(firstReal.date).getMonth();
      if (m !== lastMonth) {
        lastMonth = m;
        labels.push({ colIndex: colIdx, label: format(fromDateKey(firstReal.date), 'MMM') });
      }
    });
    return labels;
  }, [columns]);

  return (
    <section className="nap-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-3">
          <h2 className="nap-card-label">
            {year} Activity Heatmap
          </h2>
          {onChangeYear && (
            <div className="flex items-center gap-1 rounded-full border border-white/10 bg-black/30 p-0.5 text-[10px]">
              {[year - 1, year, year + 1].map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => onChangeYear(y)}
                  className={`rounded-full px-2 py-0.5 font-semibold tabular-nums cursor-pointer transition-colors ${
                    y === year ? 'bg-[var(--nap-accent-soft)] text-[var(--nap-bg-canvas)]' : 'text-[var(--nap-text-secondary)] hover:text-white'
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>
          )}
          {hovered && (
            <span className="rounded-full border border-[var(--nap-accent)]/25 bg-black/40 px-2.5 py-0.5 text-[11px] text-[var(--nap-text-main)] tabular-nums">
              {format(fromDateKey(hovered.date), 'MMM d')}: {hovered.habitsDone} habits · {hovered.tasksDone} tasks · {hovered.waterGlasses}w · {hovered.moveMinutes}m
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 text-[11px] text-[var(--nap-text-secondary)]">
          <span className="md:hidden text-[10px] text-[var(--nap-text-muted)]">Swipe →</span>
          <span className="tabular-nums">{loggedDaysCount} logged</span>
          <div className="hidden sm:flex items-center gap-1">
            <span>Less</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className={`h-2.5 w-2.5 rounded-[3px] ${LEVEL_STYLES[lvl as 0 | 1 | 2 | 3 | 4]}`}
              />
            ))}
            <span>More</span>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="min-w-[780px]">
          <div className="flex gap-[3px] mb-1.5 text-[10px] text-[var(--nap-text-muted)] relative h-3.5">
            {monthLabels.map((ml) => (
              <span
                key={`${ml.colIndex}_${ml.label}`}
                style={{ left: `${(ml.colIndex / columns.length) * 100}%` }}
                className="absolute top-0 uppercase tracking-wider"
              >
                {ml.label}
              </span>
            ))}
          </div>

          <div
            className="grid gap-[3px]"
            style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}
          >
            {columns.map((col, colIdx) => (
              <div key={colIdx} className="grid grid-rows-7 gap-[3px]">
                {col.map((cell, rowIdx) => {
                  if (!cell) {
                    return <div key={`pad_${rowIdx}`} className="aspect-square rounded-[3px]" />;
                  }
                  const isToday = cell.date === todayKey;
                  return (
                    <button
                      key={cell.date}
                      type="button"
                      aria-label={`${cell.date}: score ${cell.score}`}
                      onMouseEnter={() => setHovered(cell)}
                      onMouseLeave={() => setHovered(null)}
                      onClick={() => onSelectDay(cell)}
                      className={`aspect-square w-full rounded-[3px] transition-transform hover:scale-125 cursor-pointer ${
                        LEVEL_STYLES[cell.level]
                      } ${isToday ? 'ring-1.5 ring-[#F5FFF6] ring-offset-1 ring-offset-[var(--nap-bg-canvas)]' : ''}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
