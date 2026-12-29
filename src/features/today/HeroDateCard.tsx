import { format } from 'date-fns';
import { daysUntilYear, formatTimeString, fromDateKey, getGreeting } from '../../lib/dates';
import type { TaskItem, TimeFormat } from '../../types/models';

interface HeroDateCardProps {
  dateKey: string;
  activeYear: number;
  completionPct: number;
  completedUnits: number;
  totalUnits: number;
  nextTask?: TaskItem;
  timeFormat: TimeFormat;
}

export function HeroDateCard({
  dateKey,
  activeYear,
  completionPct,
  completedUnits,
  totalUnits,
  nextTask,
  timeFormat,
}: HeroDateCardProps) {
  const dateObj = fromDateKey(dateKey);
  const monthDay = format(dateObj, 'MMM d').toUpperCase();
  const monthYear = format(dateObj, 'MMMM yyyy');
  const daysLeft = daysUntilYear(activeYear, dateKey);
  const yearLabel =
    daysLeft > 0
      ? `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} to ${activeYear}`
      : daysLeft === 0
        ? `Happy ${activeYear}!`
        : `${Math.abs(daysLeft)} days into ${activeYear}`;

  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (completionPct / 100) * circumference;

  const yearStart = new Date(dateObj.getFullYear(), 0, 1).getTime();
  const yearEnd = new Date(dateObj.getFullYear() + 1, 0, 1).getTime();
  const yearProgressPct = Math.max(
    4,
    Math.min(100, Math.round(((dateObj.getTime() - yearStart) / (yearEnd - yearStart)) * 100))
  );

  return (
    <section className="nap-card-hero flex flex-col justify-between p-4 sm:p-5 min-h-[172px] overflow-hidden">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-5xl sm:text-[62px] font-extrabold leading-[0.88] tracking-[0.02em] text-[var(--nap-text-main)] drop-shadow-[0_2px_18px_rgba(255,255,255,0.2)]">
            {monthDay}
          </h1>
          <p className="mt-2.5 text-sm sm:text-[15px] font-medium text-[#EBF7EE]">
            {getGreeting()}
          </p>
          <p className="mt-0.5 text-xs text-[#C6E8D0]/85 truncate">
            {nextTask
              ? `Next up: ${nextTask.title}${nextTask.time ? ` at ${formatTimeString(nextTask.time, timeFormat)}` : ''}.`
              : `${completedUnits.toFixed(completedUnits % 1 ? 1 : 0)} of ${totalUnits} daily targets logged.`}
          </p>
        </div>

        {/* Circular SVG Completion Ring */}
        <div className="relative flex h-[82px] w-[82px] shrink-0 items-center justify-center rounded-full bg-[var(--nap-bg-deep)]/30 border border-white/10">
          <svg className="h-[78px] w-[78px] -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
            <circle
              cx="40"
              cy="40"
              r={radius}
              fill="none"
              stroke="rgba(220,255,232,0.18)"
              strokeWidth="5"
            />
            <circle
              cx="40"
              cy="40"
              r={radius}
              fill="none"
              stroke="#EFFFF3"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{
                transition: 'stroke-dashoffset 450ms cubic-bezier(0.22, 1, 0.36, 1)',
                filter: 'drop-shadow(0 0 6px rgba(var(--nap-accent-rgb), 0.75))',
              }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
            <span className="font-display text-2xl font-bold text-[var(--nap-text-main)] tabular-nums">
              {completionPct}
              <span className="text-xs font-semibold align-top ml-0.5">%</span>
            </span>
            <span className="text-[10px] uppercase tracking-wider text-[#C6E8D0]/80 mt-0.5">
              today
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-[11px] font-medium text-[#D5F1DC]/85 mb-1.5">
          <span>{yearLabel}</span>
          <span>{monthYear}</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#071D13]/45 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${yearProgressPct}%`,
              background: 'linear-gradient(90deg, var(--nap-accent-soft), var(--nap-accent-bright))',
              boxShadow: '0 0 10px rgba(var(--nap-accent-rgb), 0.75)',
            }}
          />
        </div>
      </div>
    </section>
  );
}
