import { ArrowUpRight, Minus, Moon, Plus } from 'lucide-react';
import { db } from '../../db/database';
import { getDayLetter } from '../../lib/dates';

interface SleepCardProps {
  dateKey: string;
  todayHours: number;
  target: number;
  avg7: number;
  days: Array<{ date: string; hours: number }>;
  onOpenHistory?: () => void;
}

export function SleepCard({ dateKey, todayHours, target, avg7, days, onOpenHistory }: SleepCardProps) {
  const maxBarHours = Math.max(9.5, target + 1.5, ...days.map((d) => d.hours));

  const updateSleep = async (dk: string, nextHours: number) => {
    const clamped = Math.max(0, Math.min(16, Math.round(nextHours * 4) / 4));
    await db.sleepLogs.put({
      date: dk,
      hours: clamped,
      target,
      updatedAt: new Date().toISOString(),
    });
  };

  const formattedToday =
    todayHours > 0 ? (Number.isInteger(todayHours) ? String(todayHours) : todayHours.toFixed(2).replace(/0$/, '')) : '—';

  const targetLinePct = Math.min(92, Math.max(15, (target / maxBarHours) * 100));

  return (
    <section className="nap-card flex flex-col justify-between p-4 min-h-[164px]">
      <div className="flex items-center justify-between gap-2">
        <div className="nap-card-label">
          <span className="nap-icon-badge">
            <Moon className="h-3 w-3 stroke-[2.5]" />
          </span>
          Sleep
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-[var(--nap-text-secondary)] tabular-nums">
            7 night avg {avg7 > 0 ? `${avg7}h` : '—'}
          </span>
          {onOpenHistory && (
            <button
              type="button"
              onClick={onOpenHistory}
              title="View sleep history in Insights"
              aria-label="View sleep history in Insights"
              className="rounded-md p-0.5 text-[var(--nap-text-muted)] hover:text-[var(--nap-accent-bright)] cursor-pointer transition-colors"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-1 font-display leading-none tabular-nums">
          <span className="text-[42px] font-bold text-[var(--nap-text-main)] tracking-tight">{formattedToday}</span>
          <span className="text-lg font-medium text-[var(--nap-text-secondary)]">h</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={todayHours <= 0}
            onClick={() => void updateSleep(dateKey, todayHours - 0.5)}
            aria-label="Decrease sleep by 30 minutes"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[var(--nap-text-main)] hover:bg-white/10 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void updateSleep(dateKey, todayHours + 0.5)}
            aria-label="Increase sleep by 30 minutes"
            className="nap-glow-btn flex h-7 w-7 items-center justify-center rounded-full cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.8]" />
          </button>
        </div>
      </div>

      {/* Interactive 7-day bar chart with dashed target line */}
      <div className="relative mt-2 flex items-end justify-between gap-1.5 h-[56px] pt-2">
        {/* Dashed target line */}
        <div
          className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-white/25"
          style={{ bottom: `calc(16px + ${(targetLinePct / 100) * 34}px)` }}
          title={`Target ${target}h`}
        />
        {days.map((d) => {
          const isToday = d.date === dateKey;
          const heightPx = d.hours > 0 ? Math.max(6, Math.round((d.hours / maxBarHours) * 36)) : 3;
          const hitTarget = d.hours >= target;
          return (
            <button
              key={d.date}
              type="button"
              title={`${d.date}: ${d.hours}h (click to add +0.5h, shift+click -0.5h)`}
              onClick={(e) =>
                void updateSleep(d.date, e.shiftKey ? d.hours - 0.5 : d.hours >= 10 ? 0 : d.hours === 0 ? 7 : d.hours + 0.5)
              }
              className="flex flex-1 flex-col items-center justify-end gap-1 h-full cursor-pointer group focus:outline-none"
            >
              <div
                className={`w-full max-w-[18px] rounded-[4px] transition-all duration-300 ${
                  isToday && d.hours > 0
                    ? 'bg-[var(--nap-accent-soft)] shadow-[0_0_12px_rgba(var(--nap-accent-rgb),0.85)]'
                    : isToday
                      ? 'bg-[var(--nap-accent)]/55'
                      : hitTarget
                        ? 'bg-[var(--nap-accent)]/60 group-hover:bg-[var(--nap-accent-bright)]'
                        : d.hours > 0
                          ? 'bg-white/28 group-hover:bg-[var(--nap-accent-bright)]/75'
                          : 'bg-white/10'
                }`}
                style={{ height: `${heightPx}px` }}
              />
              <span
                className={`text-[10px] font-semibold leading-none ${
                  isToday ? 'text-[var(--nap-accent-bright)]' : 'text-[var(--nap-text-muted)]'
                }`}
              >
                {getDayLetter(d.date)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
