import { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  GitFork,
  Sliders,
  Sun,
  X,
} from 'lucide-react';
import type { NavTab } from '../../types/models';

interface OnboardingTourProps {
  open: boolean;
  onNavigate: (tab: NavTab) => void;
  onComplete: () => void;
}

interface TourStep {
  id: string;
  targetSelector: string;
  tab: NavTab;
  title: string;
  body: string;
  icon: typeof Sun;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'daily',
    targetSelector: '[data-tour="nav-today"]',
    tab: 'today',
    title: 'Your Daily Space',
    body: 'Manage daily habits, top priorities, quick capture, water, sleep, movement, and streaks from one calm dashboard.',
    icon: Sun,
  },
  {
    id: 'week',
    targetSelector: '[data-tour="nav-week"]',
    tab: 'week',
    title: 'Plan Your Week',
    body: 'Click any slot or type naturally to schedule events, drag to reschedule with instant Undo, and review your weekly numbers.',
    icon: Calendar,
  },
  {
    id: 'year',
    targetSelector: '[data-tour="nav-year"]',
    tab: 'year',
    title: 'Think Bigger',
    body: 'Set yearly goals with milestones, rate your Life Wheel across eight areas, and watch your activity heatmap fill in over time.',
    icon: Compass,
  },
  {
    id: 'maps',
    targetSelector: '[data-tour="nav-maps"]',
    tab: 'maps',
    title: 'Connect Ideas & Insights',
    body: 'Use Maps for visual thinking and Insights for your Reading Room, Academics, Work, Fitness history, Notes, and custom sections.',
    icon: GitFork,
  },
  {
    id: 'me',
    targetSelector: '[data-tour="nav-me"]',
    tab: 'me',
    title: 'Make It Yours',
    body: 'Customize automatic time-of-day themes, personal targets, and export or import full local backups anytime. Replay this guide here.',
    icon: Sliders,
  },
];

export function OnboardingTour({ open, onNavigate, onComplete }: OnboardingTourProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const step = TOUR_STEPS[stepIdx];

  useEffect(() => {
    if (!open) {
      setStepIdx(0);
      return;
    }
    onNavigate(step.tab);
  }, [open, step.tab, onNavigate]);

  useEffect(() => {
    if (!open) return;
    const measure = () => {
      const el = document.querySelector(step.targetSelector);
      if (el) {
        setRect(el.getBoundingClientRect());
      } else {
        setRect(null);
      }
    };
    measure();
    const raf = window.requestAnimationFrame(measure);
    const timer = window.setTimeout(measure, 120);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [open, step.targetSelector, stepIdx]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onComplete();
      if (e.key === 'ArrowRight') {
        if (stepIdx < TOUR_STEPS.length - 1) setStepIdx((i) => i + 1);
        else onComplete();
      }
      if (e.key === 'ArrowLeft' && stepIdx > 0) setStepIdx((i) => i - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, stepIdx, onComplete]);

  if (!open) return null;

  const Icon = step.icon;
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === TOUR_STEPS.length - 1;

  // Position floating card cleanly below highlighted nav pill (clamped inside viewport)
  const cardWidth = 360;
  const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const left = rect
    ? Math.max(16, Math.min(viewportW - cardWidth - 16, rect.left + rect.width / 2 - cardWidth / 2))
    : Math.max(16, (viewportW - cardWidth) / 2);
  const top = rect ? Math.min(rect.bottom + 18, 120) : 96;

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label="Welcome tutorial"
    >
      {/* Subtle scrim so user still sees the real app */}
      <div
        className="absolute inset-0 bg-black/48 backdrop-blur-[1.5px] transition-opacity duration-300"
      />

      {/* Spotlight ring around active navigation tab */}
      {rect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-full transition-all duration-300"
          style={{
            left: rect.left - 5,
            top: rect.top - 5,
            width: rect.width + 10,
            height: rect.height + 10,
            boxShadow:
              '0 0 0 2px var(--nap-accent-bright), 0 0 28px rgba(var(--nap-accent-rgb), 0.72), 0 0 0 9999px rgba(2, 10, 7, 0.35)',
          }}
        />
      )}

      {/* Compact guided tour popover */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="fixed z-10 w-[calc(100vw-32px)] max-w-[360px] rounded-2xl border border-[var(--nap-accent-bright)]/35 bg-[var(--nap-bg-modal)]/95 backdrop-blur-xl p-5 shadow-[0_24px_64px_rgba(0,0,0,0.8)] transition-all duration-300"
        style={{ left: `${left}px`, top: `${top}px` }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="nap-icon-badge h-7 w-7">
              <Icon className="h-3.5 w-3.5" />
            </span>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--nap-accent-bright)] tabular-nums">
                Step {stepIdx + 1} / {TOUR_STEPS.length}
              </div>
              <h2 className="font-display text-xl font-bold uppercase tracking-wide text-[var(--nap-text-main)] leading-tight">
                {step.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onComplete}
            aria-label="Skip tutorial"
            className="rounded-lg p-1 text-[var(--nap-text-secondary)] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-[13px] leading-relaxed text-[#C9DDD0]">{step.body}</p>

        {/* Progress dots */}
        <div className="mt-4 flex items-center gap-1.5">
          {TOUR_STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Go to step ${idx + 1}`}
              onClick={() => setStepIdx(idx)}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === stepIdx
                  ? 'w-6 bg-[var(--nap-accent-bright)]'
                  : idx < stepIdx
                    ? 'w-2.5 bg-[var(--nap-accent)]/65'
                    : 'w-2 bg-white/15 hover:bg-white/30'
              }`}
            />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={onComplete}
            className="text-xs font-medium text-[var(--nap-text-secondary)] hover:text-[var(--nap-text-main)] cursor-pointer"
          >
            Skip tutorial
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--nap-text-main)] hover:bg-white/10 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) onComplete();
                else setStepIdx((i) => i + 1);
              }}
              className="nap-glow-btn inline-flex items-center gap-1 rounded-xl px-4 py-1.5 text-xs cursor-pointer"
            >
              {isLast ? (
                <>
                  <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                  Finish
                </>
              ) : (
                <>
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
