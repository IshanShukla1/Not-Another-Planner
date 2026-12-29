import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { ArrowLeft, BarChart3, Clock, FileText, Layers } from 'lucide-react';
import type { ModuleTabId } from '../../../types/models';

interface ModuleShellProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  workspaceLabel: string;
  activeTab: ModuleTabId;
  onChangeTab: (tab: ModuleTabId) => void;
  onBack?: () => void;
  backLabel?: string;
  enabled?: boolean;
  onToggleEnabled?: () => void;
  headerRight?: ReactNode;
  children: ReactNode;
}

export function ModuleShell({
  title,
  subtitle,
  icon: Icon,
  workspaceLabel,
  activeTab,
  onChangeTab,
  onBack,
  backLabel = 'All sections',
  enabled,
  onToggleEnabled,
  headerRight,
  children,
}: ModuleShellProps) {
  const tabs: Array<{ id: ModuleTabId; label: string; icon: LucideIcon }> = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'workspace', label: workspaceLabel, icon: Layers },
    { id: 'history', label: 'History', icon: Clock },
    { id: 'notes', label: 'Notes', icon: FileText },
  ];

  return (
    <div className="space-y-3">
      <section className="nap-card p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label={backLabel}
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/[0.04] text-[var(--nap-text-secondary)] hover:text-[var(--nap-text-main)] hover:border-white/25 cursor-pointer transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <span className="nap-icon-badge mt-0.5 h-8 w-8 shrink-0">
              <Icon className="h-4 w-4 stroke-[2.3]" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wide text-[var(--nap-text-main)] leading-none truncate">
                {title}
              </h2>
              <p className="mt-1 text-xs text-[var(--nap-text-secondary)]">{subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {headerRight}
            {typeof enabled === 'boolean' && onToggleEnabled && (
              <button
                type="button"
                onClick={onToggleEnabled}
                aria-pressed={enabled}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                  enabled
                    ? 'border-[var(--nap-accent-bright)]/40 bg-[var(--nap-accent)]/15 text-[var(--nap-accent-bright)]'
                    : 'border-white/15 bg-white/[0.04] text-[var(--nap-text-muted)] hover:text-[var(--nap-text-main)]'
                }`}
                title="Disabling hides this section from Overview without deleting any data."
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    enabled ? 'bg-[var(--nap-accent-bright)]' : 'bg-[var(--nap-text-muted)]'
                  }`}
                />
                {enabled ? 'Enabled' : 'Disabled'}
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          <div className="inline-flex rounded-full border border-white/10 bg-black/25 p-0.5 text-xs">
            {tabs.map((t) => {
              const TIcon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-semibold whitespace-nowrap cursor-pointer transition-all ${
                    active
                      ? 'nap-nav-active'
                      : 'text-[var(--nap-text-secondary)] hover:text-[var(--nap-text-main)]'
                  }`}
                >
                  <TIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {children}
    </div>
  );
}
