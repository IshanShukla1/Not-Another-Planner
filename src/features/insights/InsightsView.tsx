import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BarChart3,
  ChevronRight,
  FileText,
  Layers,
  LayoutGrid,
} from 'lucide-react';
import { db } from '../../db/database';
import { BUILT_IN_SECTIONS, isBuiltInEnabled } from '../../lib/insightsAnalytics';
import type { AppSettings, BuiltInSectionId, InsightsSubTab } from '../../types/models';
import { NotesView } from '../notes/NotesView';
import { InsightsOverview } from './InsightsOverview';
import { ReadingModule } from './modules/ReadingModule';
import { AcademicsModule } from './modules/AcademicsModule';
import { WorkModule } from './modules/WorkModule';
import { FitnessWellbeingModule } from './modules/FitnessWellbeingModule';
import { LearningSkillsModule } from './modules/LearningSkillsModule';
import { CustomSectionsManager } from './custom/CustomSectionsManager';
import { CustomSectionView } from './custom/CustomSectionView';
import { resolveSectionIcon } from './shared/sectionIcons';

export interface InsightsRouteIntent {
  subTab?: InsightsSubTab;
  builtInId?: BuiltInSectionId;
  nonce: number;
}

interface InsightsViewProps {
  settings: AppSettings;
  routeIntent?: InsightsRouteIntent | null;
}

const SUB_TABS: Array<{ id: InsightsSubTab; label: string; icon: typeof BarChart3 }> = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'sections', label: 'Built-in Sections', icon: Layers },
  { id: 'notes', label: 'Notes', icon: FileText },
  { id: 'custom', label: 'Custom Sections', icon: LayoutGrid },
];

export function InsightsView({ settings, routeIntent }: InsightsViewProps) {
  const [subTab, setSubTab] = useState<InsightsSubTab>('overview');
  const [activeBuiltIn, setActiveBuiltIn] = useState<BuiltInSectionId | null>(null);
  const [activeCustomId, setActiveCustomId] = useState<string | null>(null);

  useEffect(() => {
    if (!routeIntent) return;
    if (routeIntent.subTab) setSubTab(routeIntent.subTab);
    if (routeIntent.builtInId) {
      setSubTab('sections');
      setActiveBuiltIn(routeIntent.builtInId);
      setActiveCustomId(null);
    } else if (routeIntent.subTab === 'notes' || routeIntent.subTab === 'overview') {
      setActiveBuiltIn(null);
      setActiveCustomId(null);
    }
  }, [routeIntent]);

  const sectionPrefs = useLiveQuery(() => db.sectionPrefs.toArray(), []) ?? [];
  const customSections = useLiveQuery(
    () => db.customSections.orderBy('sortOrder').toArray(),
    []
  ) ?? [];

  const toggleBuiltIn = async (id: BuiltInSectionId) => {
    const nextEnabled = !isBuiltInEnabled(id, sectionPrefs);
    await db.sectionPrefs.put({
      id,
      enabled: nextEnabled,
      updatedAt: new Date().toISOString(),
    });
  };

  const toggleCustom = async (id: string, currentlyEnabled: boolean) => {
    await db.customSections.update(id, {
      enabled: !currentlyEnabled,
      updatedAt: new Date().toISOString(),
    });
  };

  const openBuiltIn = (id: BuiltInSectionId) => {
    setSubTab('sections');
    setActiveBuiltIn(id);
    setActiveCustomId(null);
  };

  const openCustom = (id: string) => {
    setSubTab('custom');
    setActiveCustomId(id);
    setActiveBuiltIn(null);
  };

  const selectedCustom = customSections.find((c) => c.id === activeCustomId);

  return (
    <div className="space-y-3">
      {/* Primary INSIGHTS Sub-Navigation */}
      <div className="flex items-center justify-between gap-2 overflow-x-auto pb-0.5">
        <div
          role="tablist"
          aria-label="Insights areas"
          className="inline-flex rounded-full border border-white/12 bg-black/30 p-1 text-xs"
        >
          {SUB_TABS.map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSubTab(t.id);
                  if (t.id !== 'sections') setActiveBuiltIn(null);
                  if (t.id !== 'custom') setActiveCustomId(null);
                }}
                className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'text-[var(--nap-accent-ink)]'
                    : 'text-[var(--nap-text-secondary)] hover:text-[var(--nap-text-main)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nap-insights-tab-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 32, mass: 0.78 }}
                    className="nap-nav-active absolute inset-0 rounded-full -z-0"
                    aria-hidden="true"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" />
                <span className="relative z-10">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. Overview */}
      {subTab === 'overview' && (
        <InsightsOverview
          onOpenBuiltIn={openBuiltIn}
          onOpenCustom={openCustom}
          onGoToSections={() => {
            setSubTab('sections');
            setActiveBuiltIn(null);
          }}
          onGoToCustom={() => {
            setSubTab('custom');
            setActiveCustomId(null);
          }}
        />
      )}

      {/* 2. Built-in Sections */}
      {subTab === 'sections' && (
        activeBuiltIn === 'reading' ? (
          <ReadingModule
            enabled={isBuiltInEnabled('reading', sectionPrefs)}
            onToggleEnabled={() => void toggleBuiltIn('reading')}
            onBack={() => setActiveBuiltIn(null)}
          />
        ) : activeBuiltIn === 'academics' ? (
          <AcademicsModule
            enabled={isBuiltInEnabled('academics', sectionPrefs)}
            onToggleEnabled={() => void toggleBuiltIn('academics')}
            onBack={() => setActiveBuiltIn(null)}
          />
        ) : activeBuiltIn === 'work' ? (
          <WorkModule
            enabled={isBuiltInEnabled('work', sectionPrefs)}
            onToggleEnabled={() => void toggleBuiltIn('work')}
            onBack={() => setActiveBuiltIn(null)}
          />
        ) : activeBuiltIn === 'fitness' ? (
          <FitnessWellbeingModule
            enabled={isBuiltInEnabled('fitness', sectionPrefs)}
            onToggleEnabled={() => void toggleBuiltIn('fitness')}
            onBack={() => setActiveBuiltIn(null)}
            waterTarget={settings.waterTarget}
            sleepTarget={settings.sleepTarget}
            moveTargetMinutes={settings.moveTargetMinutes}
          />
        ) : activeBuiltIn === 'learning' ? (
          <LearningSkillsModule
            enabled={isBuiltInEnabled('learning', sectionPrefs)}
            onToggleEnabled={() => void toggleBuiltIn('learning')}
            onBack={() => setActiveBuiltIn(null)}
          />
        ) : (
          <div className="space-y-3">
            <section className="nap-card p-5">
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--nap-text-main)]">
                Built-in Activity Sections
              </h2>
              <p className="mt-1 text-xs text-[var(--nap-text-secondary)]">
                Enable only the spaces that fit your life. Academics and Work are independent. Disabling hides a section from Overview without deleting any history.
              </p>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {BUILT_IN_SECTIONS.map((meta) => {
                const Icon = resolveSectionIcon(meta.id);
                const enabled = isBuiltInEnabled(meta.id, sectionPrefs);
                return (
                  <article
                    key={meta.id}
                    className={`nap-card p-5 flex flex-col gap-3 transition-opacity ${
                      enabled ? 'opacity-100' : 'opacity-70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="nap-icon-badge h-9 w-9 shrink-0">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-display text-xl font-bold uppercase tracking-wide text-[var(--nap-text-main)] truncate">
                            {meta.label}
                          </h3>
                          <div className="text-[10px] uppercase tracking-wider text-[var(--nap-text-muted)]">
                            {meta.accentHint}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        aria-pressed={enabled}
                        onClick={() => void toggleBuiltIn(meta.id)}
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold cursor-pointer shrink-0 transition-colors ${
                          enabled
                            ? 'border-[var(--nap-accent-bright)]/40 bg-[var(--nap-accent)]/15 text-[var(--nap-accent-bright)]'
                            : 'border-white/15 bg-white/[0.04] text-[var(--nap-text-muted)] hover:text-[var(--nap-text-main)]'
                        }`}
                      >
                        {enabled ? 'Enabled' : 'Disabled'}
                      </button>
                    </div>

                    <p className="text-xs leading-relaxed text-[var(--nap-text-secondary)]">
                      {meta.description}
                    </p>

                    <div className="mt-auto pt-2 border-t border-white/[0.07] flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => setActiveBuiltIn(meta.id)}
                        className="inline-flex items-center gap-1 rounded-full bg-[var(--nap-accent)]/15 border border-[var(--nap-accent-bright)]/35 px-3.5 py-1.5 text-xs font-semibold text-[var(--nap-accent-bright)] hover:bg-[var(--nap-accent)]/25 cursor-pointer"
                      >
                        Open
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )
      )}

      {/* 3. Notes (full preserved Notes workspace) */}
      {subTab === 'notes' && <NotesView embeddedInInsights />}

      {/* 4. Custom Sections */}
      {subTab === 'custom' && (
        selectedCustom ? (
          <CustomSectionView
            section={selectedCustom}
            onBack={() => setActiveCustomId(null)}
            onToggleEnabled={() => void toggleCustom(selectedCustom.id, selectedCustom.enabled)}
          />
        ) : (
          <CustomSectionsManager
            sections={customSections}
            onOpenSection={(id) => setActiveCustomId(id)}
          />
        )
      )}
    </div>
  );
}
