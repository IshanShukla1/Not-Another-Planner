import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { db } from './db/database';
import { ensureSeeded } from './db/seedData';
import {
  applyAppearanceToDocument,
  getAppearanceConfig,
  resolveAppearance,
  type TimePeriod,
} from './lib/themeEngine';
import { NAP_PAGE_VARIANTS } from './lib/motionPresets';
import { WALLPAPER_VISIBILITY_PRESETS, type ProcessedWallpaper } from './lib/wallpaper';
import type { AppearanceConfig, BuiltInSectionId, InsightsSubTab, NavTab } from './types/models';
import { TopNav } from './components/layout/TopNav';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { ToastProvider } from './components/ui/ToastProvider';
import { OnboardingTour } from './components/onboarding/OnboardingTour';
import { CommandPalette } from './components/command/CommandPalette';
import { ShortcutsDialog } from './components/command/ShortcutsDialog';
import { TodayView } from './features/today/TodayView';
import { WeekView } from './features/week/WeekView';
import { YearView } from './features/year/YearView';
import { MapsView } from './features/maps/MapsView';
import { InsightsView, type InsightsRouteIntent } from './features/insights/InsightsView';
import { MeView } from './features/me/MeView';

function PlannerShell() {
  const [ready, setReady] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [draftAppearance, setDraftAppearance] = useState<AppearanceConfig | null>(null);
  const [draftWallpaper, setDraftWallpaper] = useState<ProcessedWallpaper | 'remove' | null>(null);
  const [previewPeriod, setPreviewPeriod] = useState<TimePeriod | null>(null);
  const [savedWallpaperUrl, setSavedWallpaperUrl] = useState<string | null>(null);
  const [draftWallpaperUrl, setDraftWallpaperUrl] = useState<string | null>(null);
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
  const savedWallpaper = useLiveQuery(() => db.wallpapers.get('active'), []);
  const savedAppearance = useMemo(() => getAppearanceConfig(settings), [settings]);
  const effectiveAppearance = draftAppearance ?? savedAppearance;

  // Safely manage Object URLs for persisted & live-preview wallpapers
  useEffect(() => {
    if (!savedWallpaper?.blob) {
      setSavedWallpaperUrl(null);
      return;
    }
    const url = URL.createObjectURL(savedWallpaper.blob);
    setSavedWallpaperUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [savedWallpaper?.blob, savedWallpaper?.updatedAt]);

  useEffect(() => {
    if (!draftWallpaper || draftWallpaper === 'remove') {
      setDraftWallpaperUrl(null);
      return;
    }
    const url = URL.createObjectURL(draftWallpaper.blob);
    setDraftWallpaperUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [draftWallpaper]);

  const activeWallpaperUrl =
    draftWallpaper === 'remove'
      ? null
      : draftWallpaperUrl ?? (effectiveAppearance.wallpaperEnabled ? savedWallpaperUrl : null);
  const wallpaperMeta =
    draftWallpaper && draftWallpaper !== 'remove'
      ? {
          fileName: draftWallpaper.fileName,
          width: draftWallpaper.width,
          height: draftWallpaper.height,
          sizeBytes: draftWallpaper.sizeBytes,
        }
      : draftWallpaper === 'remove'
        ? null
        : savedWallpaper
          ? {
              fileName: savedWallpaper.fileName,
              width: savedWallpaper.width,
              height: savedWallpaper.height,
              sizeBytes: savedWallpaper.sizeBytes,
            }
          : null;
  const wallpaperPreset =
    WALLPAPER_VISIBILITY_PRESETS[effectiveAppearance.wallpaperVisibility ?? 'balanced'];

  // Global Quick Find (Ctrl/Cmd+K) & Keyboard Shortcuts (?)
  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      if (e.key === '?' && !isTyping && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, []);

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
      const nowIso = new Date().toISOString();
      if (draftWallpaper === 'remove') {
        await db.wallpapers.delete('active');
      } else if (draftWallpaper) {
        await db.wallpapers.put({
          id: 'active',
          blob: draftWallpaper.blob,
          mimeType: draftWallpaper.mimeType,
          fileName: draftWallpaper.fileName,
          width: draftWallpaper.width,
          height: draftWallpaper.height,
          sizeBytes: draftWallpaper.sizeBytes,
          updatedAt: nowIso,
        });
      }
      await db.settings.update('default', {
        appearance: next,
        themeMode: next.timeOfDayEnabled ? 'auto' : 'classic',
        updatedAt: nowIso,
      });
      setDraftAppearance(null);
      setDraftWallpaper(null);
      setPreviewPeriod(null);
    },
    [draftWallpaper]
  );

  const cancelDraftAppearance = useCallback(() => {
    setDraftAppearance(null);
    setDraftWallpaper(null);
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
      {/* Optical SVG displacement & chromatic aberration filter for Pure Glass edge refraction */}
      <svg width="0" height="0" className="pointer-events-none fixed -z-10" aria-hidden="true">
        <defs>
          <filter
            id="nap-pure-glass-refract"
            x="-12%"
            y="-12%"
            width="124%"
            height="124%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.014 0.018"
              numOctaves="2"
              seed="7"
              result="noise"
            />
            <feGaussianBlur in="noise" stdDeviation="2.6" result="softMap" />

            {/* Red channel refraction pass */}
            <feDisplacementMap
              in="SourceGraphic"
              in2="softMap"
              scale="30"
              xChannelSelector="R"
              yChannelSelector="G"
              result="dispR"
            />
            <feColorMatrix
              in="dispR"
              type="matrix"
              values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="redOnly"
            />

            {/* Green channel refraction pass */}
            <feDisplacementMap
              in="SourceGraphic"
              in2="softMap"
              scale="23"
              xChannelSelector="R"
              yChannelSelector="G"
              result="dispG"
            />
            <feColorMatrix
              in="dispG"
              type="matrix"
              values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="greenOnly"
            />

            {/* Blue channel refraction pass */}
            <feDisplacementMap
              in="SourceGraphic"
              in2="softMap"
              scale="16"
              xChannelSelector="R"
              yChannelSelector="G"
              result="dispB"
            />
            <feColorMatrix
              in="dispB"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
              result="blueOnly"
            />

            <feBlend in="redOnly" in2="greenOnly" mode="screen" result="rg" />
            <feBlend in="rg" in2="blueOnly" mode="screen" result="prism" />
          </filter>

          {/* Clean monochrome optical refraction (no chromatic aberration) for tablet edges */}
          <filter
            id="nap-pure-glass-edge"
            x="-10%"
            y="-10%"
            width="120%"
            height="120%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.012 0.016"
              numOctaves="2"
              seed="11"
              result="edgeNoise"
            />
            <feGaussianBlur in="edgeNoise" stdDeviation="2.8" result="edgeSoftMap" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="edgeSoftMap"
              scale="28"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Custom local wallpaper layer — always behind dark scrim + theme tint + glass panels */}
      <AnimatePresence>
        {activeWallpaperUrl && (
          <motion.div
            key={activeWallpaperUrl}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
            aria-hidden="true"
          >
            <img
              src={activeWallpaperUrl}
              alt=""
              className="h-full w-full object-cover object-center transition-[opacity,filter] duration-500"
              style={{
                opacity: wallpaperPreset.imageOpacity,
                filter: wallpaperPreset.blurPx > 0 ? `blur(${wallpaperPreset.blurPx}px) scale(1.02)` : undefined,
              }}
            />
            <div
              className="absolute inset-0 transition-colors duration-500"
              style={{
                background: `linear-gradient(180deg, rgba(0, 0, 0, ${wallpaperPreset.scrimAlpha}) 0%, rgba(0, 0, 0, ${Math.min(0.58, wallpaperPreset.scrimAlpha + 0.06)}) 100%)`,
              }}
            />
            <div
              className="absolute inset-0 transition-colors duration-500"
              style={{
                backgroundColor: `rgba(var(--nap-accent-rgb), ${wallpaperPreset.tintAlpha})`,
                mixBlendMode: 'multiply',
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* UX-20: Accessible skip-to-content link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60] focus:rounded-full focus:bg-[var(--nap-accent-bright)] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-[var(--nap-accent-ink)]"
      >
        Skip to main content
      </a>

      <div className="relative z-10 flex min-h-screen flex-col">
        <TopNav
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          activeYear={settings.activeYear}
          timeFormat={settings.timeFormat}
          ambientGlow={settings.ambientGlow}
          onToggleGlow={() => void toggleGlow()}
          onOpenCommandPalette={() => setPaletteOpen(true)}
        />

        <main id="main-content" className="mx-auto w-full max-w-[1600px] flex-1 px-3 sm:px-5 pb-24 md:pb-6 pt-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              variants={NAP_PAGE_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              {activeTab === 'today' && (
                <TodayView
                  settings={settings}
                  onNavigate={setActiveTab}
                  onOpenInsights={openInsights}
                />
              )}
              {activeTab === 'week' && <WeekView settings={settings} />}
              {activeTab === 'year' && <YearView settings={settings} />}
              {activeTab === 'maps' && <MapsView onNavigate={setActiveTab} />}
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
                  activeWallpaperUrl={activeWallpaperUrl}
                  wallpaperMeta={wallpaperMeta}
                  hasDraftWallpaper={draftWallpaper !== null}
                  onChangeDraftWallpaper={setDraftWallpaper}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <MobileBottomNav
        activeTab={activeTab}
        activeYear={settings.activeYear}
        onChangeTab={setActiveTab}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        onNavigateTab={setActiveTab}
        onOpenInsights={openInsights}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />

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
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <PlannerShell />
      </ToastProvider>
    </MotionConfig>
  );
}
