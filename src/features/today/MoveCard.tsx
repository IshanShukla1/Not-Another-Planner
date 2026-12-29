import { Activity, ArrowUpRight } from 'lucide-react';
import { db } from '../../db/database';

interface MoveCardProps {
  dateKey: string;
  minutes: number;
  target: number;
  weeklySessions?: number;
  weeklySessionTarget?: number;
  onOpenHistory?: () => void;
}

export function MoveCard({ dateKey, minutes, target, weeklySessions, weeklySessionTarget, onOpenHistory }: MoveCardProps) {
  const safeTarget = Math.max(5, target);
  const pct = Math.min(1, minutes / safeTarget);
  const radius = 29;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - pct * circumference;

  const adjust = async (delta: number) => {
    const next = Math.max(0, Math.min(480, minutes + delta));
    await db.moveLogs.put({
      date: dateKey,
      minutes: next,
      target: safeTarget,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <section className="nap-card flex flex-col justify-between p-4 min-h-[164px]">
      <div className="flex items-center justify-between gap-2">
        <div className="nap-card-label">
          <span className="nap-icon-badge">
            <Activity className="h-3 w-3 stroke-[2.5]" />
          </span>
          Exercise
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-[var(--nap-text-secondary)] tabular-nums">
            {weeklySessionTarget ? `${weeklySessions ?? 0}/${weeklySessionTarget} wk` : `goal ${safeTarget} min`}
          </span>
          {onOpenHistory && (
            <button
              type="button"
              onClick={onOpenHistory}
              title="View exercise trends in Insights"
              aria-label="View exercise trends in Insights"
              className="rounded-md p-0.5 text-[var(--nap-text-muted)] hover:text-[var(--nap-accent-bright)] cursor-pointer transition-colors"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-2 flex items-center gap-3 flex-1">
        {/* Progress Ring */}
        <div className="relative flex h-[74px] w-[74px] shrink-0 items-center justify-center">
          <svg className="h-[74px] w-[74px] -rotate-90" viewBox="0 0 70 70" aria-hidden="true">
            <circle
              cx="35"
              cy="35"
              r={radius}
              fill="none"
              stroke="rgba(160, 200, 175, 0.16)"
              strokeWidth="5"
            />
            <circle
              cx="35"
              cy="35"
              r={radius}
              fill="none"
              stroke="var(--nap-accent-bright)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{
                transition: 'stroke-dashoffset 320ms cubic-bezier(0.22,1,0.36,1), stroke 500ms ease',
                filter: pct > 0 ? 'drop-shadow(0 0 6px rgba(var(--nap-accent-rgb), 0.7))' : undefined,
              }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
            <span className="font-display text-2xl font-bold text-[var(--nap-text-main)] tabular-nums">
              {minutes}
            </span>
            <span className="text-[10px] uppercase tracking-wider text-[var(--nap-text-muted)]">min</span>
          </div>
        </div>

        {/* Pill buttons mirroring reference video */}
        <div className="flex flex-1 flex-col gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => void adjust(15)}
            className="nap-glow-btn w-full rounded-full py-1.5 text-xs font-bold cursor-pointer"
          >
            + 15
          </button>
          <button
            type="button"
            onClick={() => void adjust(5)}
            className="w-full rounded-full border border-white/15 bg-white/[0.06] py-1 text-xs font-semibold text-[var(--nap-text-main)] hover:border-[var(--nap-accent)]/40 hover:bg-[var(--nap-accent)]/10 cursor-pointer transition-colors"
          >
            + 5
          </button>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={minutes <= 0}
              onClick={() => void adjust(-10)}
              className="rounded-full border border-white/10 bg-white/[0.03] py-1 text-[11px] font-medium text-[var(--nap-text-secondary)] hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
            >
              -10
            </button>
            <button
              type="button"
              disabled={minutes <= 0}
              onClick={() => void adjust(-5)}
              className="rounded-full border border-white/10 bg-white/[0.03] py-1 text-[11px] font-medium text-[var(--nap-text-secondary)] hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
            >
              -5
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
