import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db/database';
import { ensureSeeded } from './db/seedData';
import {
  applyAppearanceToDocument,
  getAppearanceConfig,
  resolveAppearance,
  type TimePeriod,
} from './lib/themeEngine';
import type { AppearanceConfig, BuiltInSectionId, InsightsSubTab, NavTab } from './types/models';
import { TopNav } from './components/layout/TopNav';
import { ToastProvider } from './components/ui/ToastProvider';
import { OnboardingTour } from './components/onboarding/OnboardingTour';
import { TodayView } from './features/today/TodayView';
import { WeekView } from './features/week/WeekView';
import { YearView } from './features/year/YearView';
import { MapsView } from './features/maps/MapsView';
import { InsightsView, type InsightsRouteIntent } from './features/insights/InsightsView';
import { MeView } from './features/me/MeView';

function PlannerShell() {
  const [ready, setReady] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [draftAppearance, setDraftAppearance] = useState<AppearanceConfig | null>(null);
  const [previewPeriod, setPreviewPeriod] = useState<TimePeriod | null>(null);
  const lastThemeSigRef = useRef('');
  const [insightsIntent, setInsightsIntent] = useState<InsightsRouteIntent | null>(() => {
    const hash = window.location.hash.replace('#', '');
    if (hash === 'notes') return { subTab: 'notes', nonce: 1 };
    return null;
  });
  const [activeTab, setActiveTab] = useState<NavTab>(() => {
    const hash = window.location.hash.replace('#', '');
    if (hash === 'notes') return 'insights';
    return ['today', 'week', 'year', 'maps', 'insights', 'me'].includes(hash)
      ? (hash as NavTab)
      : 'today';
  });

  useEffect(() => {
    let mounted = true;
    void ensureSeeded().then(() => {
      if (mounted) setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    window.location.hash = activeTab;
  }, [activeTab]);

  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash.replace('#', '');
      if (h === 'notes') {
        setActiveTab('insights');
        setInsightsIntent({ subTab: 'notes', nonce: Date.now() });
        return;
      }
      if (['today', 'week', 'year', 'maps', 'insights', 'me'].includes(h)) {
        setActiveTab(h as NavTab);
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const savedAppearance = useMemo(() => getAppearanceConfig(settings), [settings]);
  const effectiveAppearance = draftAppearance ?? savedAppearance;

  // Automatically trigger onboarding once on first launch
  useEffect(() => {
    if (ready && settings && !settings.onboardingCompleted) {
      setTourOpen(true);
    }
  }, [ready, settings?.onboardingCompleted]);

  // Apply centralized v1.1.0 appearance configuration (live preview or persisted)
  useEffect(() => {
    const syncTheme = () => {
      const resolved = resolveAppearance(effectiveAppearance, new Date(), previewPeriod);
      if (resolved.signature !== lastThemeSigRef.current) {
        lastThemeSigRef.current = resolved.signature;
        applyAppearanceToDocument(resolved);
      }
    };
    syncTheme();
    const interval = window.setInterval(syncTheme, 30_000);
    window.addEventListener('focus', syncTheme);
    document.addEventListener('visibilitychange', syncTheme);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', syncTheme);
      document.removeEventListener('visibilitychange', syncTheme);
    };
  }, [effectiveAppearance, previewPeriod]);

  const completeTour = useCallback(async () => {
    setTourOpen(false);
    await db.settings.update('default', {
      onboardingCompleted: true,
      updatedAt: new Date().toISOString(),
    });
  }, []);

  const replayTour = useCallback(() => {
    setTourOpen(true);
  }, []);

  const openInsights = useCallback((subTab?: InsightsSubTab, builtInId?: BuiltInSectionId) => {
    setInsightsIntent({ subTab, builtInId, nonce: Date.now() });
    setActiveTab('insights');
  }, []);

  const applyDraftAppearance = useCallback(
    async (next: AppearanceConfig) => {
      await db.settings.update('default', {
        appearance: next,
        themeMode: next.timeOfDayEnabled ? 'auto' : 'classic',
        updatedAt: new Date().toISOString(),
      });
      setDraftAppearance(null);
      setPreviewPeriod(null);
    },
    []
  );

  const cancelDraftAppearance = useCallback(() => {
    setDraftAppearance(null);
    setPreviewPeriod(null);
  }, []);

  if (!ready || !settings) {
    return (
      <div className="app-canvas glow-on flex items-center justify-center">
        <div className="relative z-10 text-center space-y-2">
          <div className="font-display text-2xl font-extrabold tracking-[0.12em] text-[var(--nap-accent-bright)] uppercase animate-pulse">
            Not Another Planner
          </div>
          <div className="text-xs text-[var(--nap-text-secondary)]">Loading local workspace...</div>
        </div>
      </div>
    );
  }

  const toggleGlow = async () => {
    await db.settings.update('default', {
      ambientGlow: !settings.ambientGlow,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className={`app-canvas ${settings.ambientGlow ? 'glow-on' : ''}`}>
      <div className="relative z-10 flex min-h-screen flex-col">
        <TopNav
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          activeYear={settings.activeYear}
          timeFormat={settings.timeFormat}
          ambientGlow={settings.ambientGlow}
          onToggleGlow={() => void toggleGlow()}
        />

        <main className="mx-auto w-full max-w-[1600px] flex-1 px-3 sm:px-5 pb-6 pt-1">
          {activeTab === 'today' && (
            <TodayView
              settings={settings}
              onNavigate={setActiveTab}
              onOpenInsights={openInsights}
            />
          )}
          {activeTab === 'week' && <WeekView settings={settings} />}
          {activeTab === 'year' && <YearView settings={settings} />}
          {activeTab === 'maps' && <MapsView />}
          {activeTab === 'insights' && (
            <InsightsView settings={settings} routeIntent={insightsIntent} />
          )}
          {activeTab === 'me' && (
            <MeView
              settings={settings}
              savedAppearance={savedAppearance}
              draftAppearance={draftAppearance}
              previewPeriod={previewPeriod}
              onChangeDraftAppearance={setDraftAppearance}
              onChangePreviewPeriod={setPreviewPeriod}
              onApplyAppearance={applyDraftAppearance}
              onCancelAppearance={cancelDraftAppearance}
              onReplayTutorial={replayTour}
            />
          )}
        </main>
      </div>

      <OnboardingTour
        open={tourOpen}
        onNavigate={setActiveTab}
        onComplete={() => void completeTour()}
      />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <PlannerShell />
    </ToastProvider>
  );
}
