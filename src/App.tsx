import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db/database';
import { ensureSeeded } from './db/seedData';
import {
  applyThemeToDocument,
  resolveTheme,
  type ThemePreviewOverride,
} from './lib/themeEngine';
import type { NavTab } from './types/models';
import { TopNav } from './components/layout/TopNav';
import { ToastProvider } from './components/ui/ToastProvider';
import { OnboardingTour } from './components/onboarding/OnboardingTour';
import { TodayView } from './features/today/TodayView';
import { WeekView } from './features/week/WeekView';
import { YearView } from './features/year/YearView';
import { MapsView } from './features/maps/MapsView';
import { NotesView } from './features/notes/NotesView';
import { MeView } from './features/me/MeView';

function PlannerShell() {
  const [ready, setReady] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [themePreview, setThemePreview] = useState<ThemePreviewOverride | null>(null);
  const lastThemeSigRef = useRef('');
  const [activeTab, setActiveTab] = useState<NavTab>(() => {
    const hash = window.location.hash.replace('#', '') as NavTab;
    return ['today', 'week', 'year', 'maps', 'notes', 'me'].includes(hash) ? hash : 'today';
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
      const h = window.location.hash.replace('#', '') as NavTab;
      if (['today', 'week', 'year', 'maps', 'notes', 'me'].includes(h)) {
        setActiveTab(h);
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const settings = useLiveQuery(() => db.settings.get('default'), []);

  // Automatically trigger onboarding once on first launch
  useEffect(() => {
    if (ready && settings && !settings.onboardingCompleted) {
      setTourOpen(true);
    }
  }, [ready, settings?.onboardingCompleted]);

  // Apply dynamic time-of-day + day-of-week theme cleanly without unnecessary React re-renders
  useEffect(() => {
    const mode = settings?.themeMode ?? 'auto';
    const syncTheme = () => {
      const resolved = resolveTheme(mode, new Date(), themePreview);
      if (resolved.signature !== lastThemeSigRef.current) {
        lastThemeSigRef.current = resolved.signature;
        applyThemeToDocument(resolved);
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
  }, [settings?.themeMode, themePreview]);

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

  if (!ready || !settings) {
    return (
      <div className="app-canvas glow-on flex items-center justify-center">
        <div className="relative z-10 text-center space-y-2">
          <div className="font-display text-2xl font-extrabold tracking-[0.12em] text-[#91F0A9] uppercase animate-pulse">
            Not Another Planner
          </div>
          <div className="text-xs text-[#8DA899]">Loading local workspace...</div>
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
          {activeTab === 'today' && <TodayView settings={settings} onNavigate={setActiveTab} />}
          {activeTab === 'week' && <WeekView settings={settings} />}
          {activeTab === 'year' && <YearView settings={settings} />}
          {activeTab === 'maps' && <MapsView />}
          {activeTab === 'notes' && <NotesView />}
          {activeTab === 'me' && (
            <MeView
              settings={settings}
              onReplayTutorial={replayTour}
              themePreview={themePreview}
              onChangeThemePreview={setThemePreview}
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
