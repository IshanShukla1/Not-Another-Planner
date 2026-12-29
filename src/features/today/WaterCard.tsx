import { useState } from 'react';
import { ArrowUpRight, Droplet, Minus, Plus } from 'lucide-react';
import { db } from '../../db/database';

interface WaterCardProps {
  dateKey: string;
  glasses: number;
  target: number; // 0 = not configured yet
  servingMl: number;
  onOpenHistory?: () => void;
}

export function WaterCard({ dateKey, glasses, target, servingMl, onOpenHistory }: WaterCardProps) {
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetDraft, setTargetDraft] = useState(target > 0 ? String(target) : '');
  const hasTarget = target > 0;
  const safeTarget = hasTarget ? target : 8;
  const fillRatio = hasTarget ? Math.max(0, Math.min(1, glasses / safeTarget)) : glasses > 0 ? Math.min(1, glasses / 8) : 0;
  const fillHeight = Math.round(fillRatio * 74); // glass interior height 74
  const fillY = 82 - fillHeight;

  const setGlasses = async (nextVal: number) => {
    const clamped = Math.max(0, Math.min(24, nextVal));
    await db.waterLogs.put({
      date: dateKey,
      glasses: clamped,
      target: hasTarget ? target : 0,
      updatedAt: new Date().toISOString(),
    });
  };

  const commitTarget = async () => {
    setEditingTarget(false);
    const num = Number(targetDraft);
    if (!Number.isFinite(num) || num <= 0) return;
    await db.settings.update('default', {
      waterTarget: Math.max(1, Math.min(24, Math.round(num))),
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <section className="nap-card flex flex-col justify-between p-4 min-h-[164px]">
      <div className="flex items-center justify-between gap-2">
        <div className="nap-card-label">
          <span className="nap-icon-badge">
            <Droplet className="h-3 w-3 stroke-[2.5]" />
          </span>
          Water
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-[var(--nap-text-muted)] tabular-nums">
            {glasses * servingMl}ml
          </span>
          {onOpenHistory && (
            <button
              type="button"
              onClick={onOpenHistory}
              title="View water trends in Insights"
              aria-label="View water trends in Insights"
              className="rounded-md p-0.5 text-[var(--nap-text-muted)] hover:text-[var(--nap-accent-bright)] cursor-pointer transition-colors"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-2 flex items-center gap-3.5 flex-1">
        {/* Tapered glowing water glass matching reference video */}
        <button
          type="button"
          onClick={() => void setGlasses(glasses + 1)}
          title="Tap glass to add 1 glass"
          className="relative shrink-0 cursor-pointer group focus:outline-none"
        >
          <svg width="56" height="90" viewBox="0 0 60 92" aria-label={`Water glass ${glasses} of ${safeTarget}`}>
            <defs>
              <clipPath id="nap-glass-clip">
                <path d="M8 8 L52 8 L46 84 C45.8 86 44 87 42 87 L18 87 C16 87 14.2 86 14 84 Z" />
              </clipPath>
              <linearGradient id="nap-water-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F5FBF6" />
                <stop offset="55%" stopColor="var(--nap-accent-bright)" />
                <stop offset="100%" stopColor="var(--nap-accent)" />
              </linearGradient>
              <filter id="nap-water-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="3.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {/* Glass background */}
            <path
              d="M7 7 L53 7 L47 85 C46.8 87 45 88 43 88 L17 88 C15 88 13.2 87 13 85 Z"
              fill="rgba(5, 18, 13, 0.72)"
              stroke="rgba(165, 215, 185, 0.35)"
              strokeWidth="1.5"
            />
            {/* Rising luminous liquid */}
            <g clipPath="url(#nap-glass-clip)">
              <rect
                x="4"
                y={glasses > 0 ? fillY : 86}
                width="52"
                height={glasses > 0 ? fillHeight + 8 : 0}
                fill="url(#nap-water-grad)"
                filter="url(#nap-water-glow)"
                style={{ transition: 'y 320ms cubic-bezier(0.22,1,0.36,1), height 320ms cubic-bezier(0.22,1,0.36,1)' }}
              />
              {/* Specular vertical highlight */}
              <rect x="13" y="14" width="3.5" height="62" rx="2" fill="rgba(255,255,255,0.22)" />
              {/* Bottom bright base rim */}
              <rect x="12" y="83" width="36" height="4" rx="2" fill="rgba(235,255,240,0.85)" />
            </g>
          </svg>
        </button>

        {/* Numeric readout + dot indicators + +/- controls */}
        <div className="flex flex-1 flex-col justify-between min-w-0">
          <div className="flex items-baseline gap-1 font-display leading-none tabular-nums">
            <span className="text-[46px] font-bold text-[var(--nap-text-main)] tracking-tight">{glasses}</span>
            {editingTarget ? (
              <input
                autoFocus
                type="number"
                min={1}
                max={24}
                value={targetDraft}
                onChange={(e) => setTargetDraft(e.target.value)}
                onBlur={() => void commitTarget()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void commitTarget();
                  if (e.key === 'Escape') setEditingTarget(false);
                }}
                placeholder="?"
                className="nap-pill-input w-12 rounded-lg px-1.5 py-0.5 text-sm font-sans"
              />
            ) : hasTarget ? (
              <button
                type="button"
                onClick={() => {
                  setTargetDraft(String(target));
                  setEditingTarget(true);
                }}
                title="Click to edit daily target"
                className="text-xl font-semibold text-[var(--nap-text-secondary)] hover:text-white cursor-pointer"
              >
                /{target}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTargetDraft('');
                  setEditingTarget(true);
                }}
                className="ml-1 rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-sans font-semibold text-[var(--nap-text-secondary)] hover:text-white cursor-pointer"
              >
                Set target
              </button>
            )}
          </div>

          <div className="mt-1.5 flex flex-wrap gap-1">
            {Array.from({ length: Math.min(safeTarget, 12) }).map((_, idx) => {
              const filled = idx < glasses;
              return (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Set water to ${idx + 1} glasses`}
                  onClick={() => void setGlasses(glasses === idx + 1 ? idx : idx + 1)}
                  className={`h-3.5 w-2.5 rounded-full transition-all cursor-pointer ${
                    filled
                      ? 'bg-[var(--nap-accent-soft)] shadow-[0_0_8px_rgba(var(--nap-accent-rgb),0.9)]'
                      : 'bg-white/18 hover:bg-[var(--nap-accent)]/45'
                  }`}
                />
              );
            })}
          </div>

          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              disabled={glasses <= 0}
              onClick={() => void setGlasses(glasses - 1)}
              aria-label="Remove glass of water"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[var(--nap-text-main)] hover:bg-white/10 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void setGlasses(glasses + 1)}
              aria-label="Add glass of water"
              className="nap-glow-btn flex h-7 w-7 items-center justify-center rounded-full cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.8]" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
