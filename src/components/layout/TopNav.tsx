import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import {
  Calendar,
  Compass,
  FileText,
  GitFork,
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
}

export function TopNav({
  activeTab,
  onChangeTab,
  activeYear,
  timeFormat,
  ambientGlow,
  onToggleGlow,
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
    { id: 'notes', label: 'Notes', icon: FileText },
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
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#051810] transition-all group-hover:scale-105"
            style={{
              background: 'linear-gradient(135deg, var(--nap-accent-bright), var(--nap-accent))',
              boxShadow: '0 0 18px rgba(var(--nap-accent-rgb), 0.55)',
            }}
          >
            <Sparkles className="h-4 w-4 stroke-[2.3]" />
          </span>
          <span className="font-display text-base sm:text-lg font-extrabold tracking-[0.06em] uppercase text-[#F0F6EF] leading-none">
            NOT ANOTHER PLANNER
          </span>
        </button>

        {/* Center floating capsule navigation bar matching reference video */}
        <nav
          aria-label="Primary"
          className="order-3 w-full sm:order-2 sm:w-auto flex items-center justify-between sm:justify-center gap-0.5 rounded-full border border-[#72C890]/20 bg-[#0A1D16]/85 p-1 backdrop-blur-md shadow-[0_6px_24px_rgba(0,0,0,0.45)] overflow-x-auto"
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
                className={`flex items-center gap-1.5 rounded-full px-3 sm:px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'nap-nav-active'
                    : 'text-[#9BAFA3] hover:text-[#F0F6EF] hover:bg-white/5'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right live clock + date + glow toggle */}
        <div className="order-2 sm:order-3 flex items-center gap-2.5">
          <div className="text-right leading-tight tabular-nums">
            <div className="text-xs font-semibold text-[#F0F6EF]">{formatClock(now, timeFormat)}</div>
            <div className="text-[11px] text-[#8FA899]">{format(now, 'EEE MMM d')}</div>
          </div>
          <button
            type="button"
            onClick={onToggleGlow}
            title={ambientGlow ? 'Ambient glow on' : 'Ambient glow off'}
            aria-label="Toggle ambient emerald glow"
            aria-pressed={ambientGlow}
            className={`flex h-7 w-7 items-center justify-center rounded-full border transition-all cursor-pointer ${
              ambientGlow
                ? 'border-[#91F0A9]/40 bg-[#55D98A]/15 text-[#91F0A9] shadow-[0_0_14px_rgba(85,217,138,0.28)]'
                : 'border-white/15 bg-white/5 text-[#657E70] hover:text-[#9BAFA3]'
            }`}
          >
            <span
              className={`h-2.5 w-2.5 rounded-full transition-colors ${
                ambientGlow ? 'bg-[#91F0A9]' : 'bg-[#657E70]'
              }`}
            />
          </button>
        </div>
      </div>
    </header>
  );
}
