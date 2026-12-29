import { useState } from 'react';
import { motion } from 'motion/react';
import {
  BarChart3,
  Calendar,
  Compass,
  GitFork,
  Keyboard,
  MoreHorizontal,
  Search,
  Sun,
  User,
} from 'lucide-react';
import type { NavTab } from '../../types/models';
import { ModalDialog } from '../ui/ModalDialog';

interface MobileBottomNavProps {
  activeTab: NavTab;
  activeYear: number;
  onChangeTab: (tab: NavTab) => void;
  onOpenCommandPalette: () => void;
  onOpenShortcuts: () => void;
}

export function MobileBottomNav({
  activeTab,
  activeYear,
  onChangeTab,
  onOpenCommandPalette,
  onOpenShortcuts,
}: MobileBottomNavProps) {
  const [moreOpen, setMoreOpen] = useState(false);

  const primaryItems: Array<{ id: NavTab; label: string; icon: typeof Sun }> = [
    { id: 'today', label: 'Today', icon: Sun },
    { id: 'week', label: 'Week', icon: Calendar },
    { id: 'year', label: String(activeYear), icon: Compass },
    { id: 'insights', label: 'Insights', icon: BarChart3 },
  ];

  const isMoreActive = activeTab === 'maps' || activeTab === 'me';

  const pickTab = (tab: NavTab) => {
    setMoreOpen(false);
    onChangeTab(tab);
  };

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        className="nap-mobile-nav fixed inset-x-0 bottom-0 z-40 md:hidden px-1.5 pt-1"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-0.5">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => pickTab(item.id)}
                className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'text-[var(--nap-accent-bright)]'
                    : 'text-[var(--nap-text-secondary)] active:text-[var(--nap-text-main)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nap-mobile-nav-indicator"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    className="absolute inset-x-2 top-0.5 h-0.5 rounded-full bg-[var(--nap-accent-bright)]"
                    aria-hidden="true"
                  />
                )}
                <Icon className="h-[19px] w-[19px] shrink-0" />
                <span className="text-[10px] font-semibold leading-none tracking-wide truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            aria-expanded={moreOpen}
            aria-label="More destinations"
            onClick={() => setMoreOpen(true)}
            className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 transition-colors cursor-pointer ${
              isMoreActive
                ? 'text-[var(--nap-accent-bright)]'
                : 'text-[var(--nap-text-secondary)] active:text-[var(--nap-text-main)]'
            }`}
          >
            {isMoreActive && (
              <motion.span
                layoutId="nap-mobile-nav-indicator"
                transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                className="absolute inset-x-2 top-0.5 h-0.5 rounded-full bg-[var(--nap-accent-bright)]"
                aria-hidden="true"
              />
            )}
            <MoreHorizontal className="h-[19px] w-[19px] shrink-0" />
            <span className="text-[10px] font-semibold leading-none tracking-wide">More</span>
          </button>
        </div>
      </nav>

      <ModalDialog
        open={moreOpen}
        onOpenChange={setMoreOpen}
        title="More"
        description="Jump to mind maps, appearance settings, or quick search."
      >
        <div className="space-y-2 pb-1">
          <button
            type="button"
            onClick={() => pickTab('maps')}
            className={`flex min-h-[52px] w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors cursor-pointer ${
              activeTab === 'maps'
                ? 'border-[var(--nap-accent-bright)]/55 bg-[var(--nap-accent)]/15 text-[var(--nap-text-main)]'
                : 'border-white/10 bg-black/25 text-[var(--nap-text-main)] hover:border-white/25'
            }`}
          >
            <span className="nap-icon-badge h-8 w-8">
              <GitFork className="h-4 w-4" />
            </span>
            <div>
              <div className="text-sm font-semibold">Maps</div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">
                Idea & project mind maps
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => pickTab('me')}
            className={`flex min-h-[52px] w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors cursor-pointer ${
              activeTab === 'me'
                ? 'border-[var(--nap-accent-bright)]/55 bg-[var(--nap-accent)]/15 text-[var(--nap-text-main)]'
                : 'border-white/10 bg-black/25 text-[var(--nap-text-main)] hover:border-white/25'
            }`}
          >
            <span className="nap-icon-badge h-8 w-8">
              <User className="h-4 w-4" />
            </span>
            <div>
              <div className="text-sm font-semibold">Me & Personalization</div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">
                Themes, fonts, glass, wallpapers & backups
              </div>
            </div>
          </button>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                onOpenCommandPalette();
              }}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-[var(--nap-text-main)] cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />
              Quick Find
            </button>
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                onOpenShortcuts();
              }}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-[var(--nap-text-main)] cursor-pointer"
            >
              <Keyboard className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />
              Shortcuts
            </button>
          </div>
        </div>
      </ModalDialog>
    </>
  );
}
