import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { motion } from 'motion/react';
import {
  BarChart3,
  Calendar,
  Compass,
  GitFork,
  Search,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import type { NavTab, TimeFormat } from '../../types/models';
import { formatClock } from '../../lib/dates';

interface TopNavProps {
  activeTab: NavTab;
  onChangeTab: (tab: NavTab) => void;
  activeYear: number;
  timeFormat: TimeFormat;
  ambientGlow: boolean;
  onToggleGlow: () => void;
  onOpenCommandPalette?: () => void;
}

export function TopNav({
  activeTab,
  onChangeTab,
  activeYear,
  timeFormat,
  ambientGlow,
  onToggleGlow,
  onOpenCommandPalette,
}: TopNavProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  const navItems: Array<{ id: NavTab; label: string; icon: typeof Sun }> = [
    { id: 'today', label: 'Today', icon: Sun },
    { id: 'week', label: 'Week', icon: Calendar },
    { id: 'year', label: String(activeYear), icon: Compass },
    { id: 'maps', label: 'Maps', icon: GitFork },
    { id: 'insights', label: 'Insights', icon: BarChart3 },
    { id: 'me', label: 'Me', icon: User },
  ];

  return (
    <header className="nap-header sticky top-0 z-40 px-3 sm:px-5 pt-2.5 pb-2 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2.5">
        {/* Brand mark matching reference video top-left */}
        <button
          type="button"
          onClick={() => onChangeTab('today')}
          className="flex items-center gap-2.5 group cursor-pointer focus:outline-none"
        >
          <span
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--nap-accent-ink)] transition-all group-hover:scale-105"
            style={{
              background: 'linear-gradient(135deg, var(--nap-accent-bright), var(--nap-accent))',
              boxShadow: '0 0 18px rgba(var(--nap-accent-rgb), 0.55)',
            }}
          >
            <Sparkles className="h-4 w-4 stroke-[2.3]" />
          </span>
          <span className="font-display text-sm sm:text-base lg:text-lg font-extrabold tracking-[0.05em] uppercase text-[var(--nap-text-main)] leading-none truncate max-w-[170px] sm:max-w-none">
            NOT ANOTHER PLANNER
          </span>
        </button>

        {/* Center floating capsule navigation bar (desktop & tablet md+) */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center justify-center gap-0.5 rounded-full border border-[var(--nap-card-border-hover)] bg-[var(--nap-bg-modal)]/85 p-1 backdrop-blur-md shadow-[0_6px_24px_rgba(0,0,0,0.45)]"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-tour={`nav-${item.id}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => onChangeTab(item.id)}
                className={`relative flex items-center gap-1.5 rounded-full px-3 sm:px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'text-[var(--nap-accent-ink)]'
                    : 'text-[var(--nap-text-secondary)] hover:text-[var(--nap-text-main)] hover:bg-white/5'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nap-active-nav-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 32, mass: 0.78 }}
                    className="nap-nav-active absolute inset-0 rounded-full -z-0"
                    aria-hidden="true"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Quick Find + live clock + date + glow toggle */}
        <div className="order-2 sm:order-3 flex items-center gap-2.5">
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              title="Quick Find (Ctrl+K)"
              aria-label="Open Quick Find command palette"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-[var(--nap-text-secondary)] hover:border-[var(--nap-accent-bright)]/45 hover:text-[var(--nap-text-main)] cursor-pointer transition-colors"
            >
              <Search className="h-3 w-3" />
              <span className="hidden md:inline">Find</span>
              <kbd className="hidden lg:inline rounded bg-white/[0.07] px-1 py-0 text-[10px] text-[var(--nap-text-muted)]">
                Ctrl K
              </kbd>
            </button>
          )}
          <div className="text-right leading-tight tabular-nums">
            <div className="text-xs font-semibold text-[var(--nap-text-main)]">{formatClock(now, timeFormat)}</div>
            <div className="hidden sm:block text-[11px] text-[var(--nap-text-secondary)]">{format(now, 'EEE MMM d')}</div>
          </div>
          <button
            type="button"
            onClick={onToggleGlow}
            title={ambientGlow ? 'Ambient glow on' : 'Ambient glow off'}
            aria-label="Toggle ambient glow"
            aria-pressed={ambientGlow}
            className={`flex h-7 w-7 items-center justify-center rounded-full border transition-all cursor-pointer ${
              ambientGlow
                ? 'border-[var(--nap-accent-bright)]/40 bg-[var(--nap-accent)]/15 text-[var(--nap-accent-bright)] shadow-[0_0_14px_rgba(var(--nap-accent-rgb),0.28)]'
                : 'border-white/15 bg-white/5 text-[var(--nap-text-muted)] hover:text-[var(--nap-text-secondary)]'
            }`}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full transition-colors ${
                ambientGlow ? 'bg-[var(--nap-accent-bright)]' : 'bg-[var(--nap-text-muted)]'
              }`}
            />
          </button>
        </div>
      </div>
    </header>
  );
}
