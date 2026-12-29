import { useRef, useState } from 'react';
import {
  Download,
  RotateCcw,
  Sliders,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { db } from '../../db/database';
import { clearAllUserData } from '../../db/seedData';
import { exportDatabaseToJson, importDatabaseFromJson } from '../../lib/backup';
import { getRuntimeLabel, isTauriDesktop } from '../../lib/platform';
import type { TimePeriod } from '../../lib/themeEngine';
import type { ProcessedWallpaper } from '../../lib/wallpaper';
import type {
  AppearanceConfig,
  AppSettings,
  DateFormat,
  TimeFormat,
  WeekStart,
} from '../../types/models';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useToast } from '../../components/ui/ToastProvider';
import { PersonalizationStudio } from './PersonalizationStudio';

interface MeViewProps {
  settings: AppSettings;
  savedAppearance: AppearanceConfig;
  draftAppearance: AppearanceConfig | null;
  previewPeriod: TimePeriod | null;
  onChangeDraftAppearance: (next: AppearanceConfig | null) => void;
  onChangePreviewPeriod: (period: TimePeriod | null) => void;
  onApplyAppearance: (next: AppearanceConfig) => Promise<void>;
  onCancelAppearance: () => void;
  onReplayTutorial: () => void;
  activeWallpaperUrl: string | null;
  wallpaperMeta: { fileName: string; width: number; height: number; sizeBytes: number } | null;
  hasDraftWallpaper: boolean;
  onChangeDraftWallpaper: (next: ProcessedWallpaper | 'remove' | null) => void;
}

export function MeView({
  settings,
  savedAppearance,
  draftAppearance,
  previewPeriod,
  onChangeDraftAppearance,
  onChangePreviewPeriod,
  onApplyAppearance,
  onCancelAppearance,
  onReplayTutorial,
  activeWallpaperUrl,
  wallpaperMeta,
  hasDraftWallpaper,
  onChangeDraftWallpaper,
}: MeViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const { pushToast } = useToast();

  const isTauri = isTauriDesktop();
  const runtimeLabel = getRuntimeLabel();

  const patch = async (updates: Partial<AppSettings>) => {
    await db.settings.update('default', { ...updates, updatedAt: new Date().toISOString() });
  };

  const handleExport = async () => {
    try {
      const json = await exportDatabaseToJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `not-another-planner-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      pushToast({
        text: activeWallpaperUrl
          ? 'Exported JSON backup. (Custom wallpaper image is stored locally and not bundled in JSON.)'
          : 'Exported full JSON backup.',
        variant: 'success',
      });
    } catch {
      pushToast({ text: 'Could not export backup.', variant: 'error' });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const { counts } = await importDatabaseFromJson(raw);
      pushToast({
        text: `Restored ${counts.habits} habits, ${counts.tasks} tasks, ${counts.events} events, ${counts.notes} notes.`,
        variant: 'success',
      });
    } catch (err) {
      pushToast({
        text: err instanceof Error ? err.message : 'Import failed.',
        variant: 'error',
      });
    } finally {
      e.target.value = '';
    }
  };

  const displayName = settings.userName.trim() || 'Your Space';

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {/* Profile Hero */}
      <section className="nap-card-hero p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-black/35 border border-white/20 font-display text-3xl font-extrabold text-[var(--nap-text-main)] uppercase">
            {displayName.slice(0, 1)}
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-wide text-[var(--nap-text-main)]">
                {displayName}
              </h1>
              <span className="rounded-full border border-white/20 bg-black/25 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-white/85">
                v1.4.0a
              </span>
            </div>
            <p className="text-xs text-white/80 mt-0.5">
              {settings.userBio || `Personal operating system · ${runtimeLabel}`}
            </p>
          </div>
        </div>
        <div className="rounded-xl bg-black/25 border border-white/10 px-4 py-2 text-right">
          <div className="text-[10px] uppercase tracking-widest text-white/75">Word of {settings.activeYear}</div>
          <div className="font-display text-2xl font-extrabold text-white tracking-wider">
            {settings.wordOfTheYear || 'UNSET'}
          </div>
        </div>
      </section>

      {/* v1.1.0 Personalization Studio */}
      <PersonalizationStudio
        savedAppearance={savedAppearance}
        draftAppearance={draftAppearance}
        previewPeriod={previewPeriod}
        onChangeDraft={onChangeDraftAppearance}
        onChangePreviewPeriod={onChangePreviewPeriod}
        onApply={onApplyAppearance}
        onCancel={onCancelAppearance}
        activeWallpaperUrl={activeWallpaperUrl}
        wallpaperMeta={wallpaperMeta}
        hasDraftWallpaper={hasDraftWallpaper}
        onChangeDraftWallpaper={onChangeDraftWallpaper}
      />

      {/* Profile + Preferences & Targets */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <section className="nap-card p-5 space-y-3.5">
          <div className="nap-card-label">
            <span className="nap-icon-badge">
              <User className="h-3 w-3" />
            </span>
            Profile
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Name</label>
            <input
              value={settings.userName}
              placeholder="Enter your name"
              onChange={(e) => void patch({ userName: e.target.value })}
              className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Bio / Focus line</label>
            <textarea
              rows={2}
              value={settings.userBio}
              placeholder="What are you focusing on this season?"
              onChange={(e) => void patch({ userBio: e.target.value })}
              className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Word of Year</label>
              <input
                value={settings.wordOfTheYear}
                placeholder="e.g. STEADY"
                onChange={(e) => void patch({ wordOfTheYear: e.target.value.toUpperCase() })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm font-semibold uppercase"
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Focus Year</label>
              <input
                type="number"
                min={2024}
                max={2035}
                value={settings.activeYear}
                onChange={(e) => void patch({ activeYear: Math.max(2024, Math.min(2035, Number(e.target.value) || 2027)) })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={onReplayTutorial}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[var(--nap-text-main)] hover:border-[var(--nap-accent-bright)]/45 cursor-pointer transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />
              Replay Tutorial
            </button>
          </div>
        </section>

        <section className="nap-card p-5 space-y-3.5">
          <div className="nap-card-label">
            <span className="nap-icon-badge">
              <Sliders className="h-3 w-3" />
            </span>
            Preferences & Targets
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Water Target (0 = unset)</label>
              <input
                type="number"
                min={0}
                max={24}
                value={settings.waterTarget}
                onChange={(e) => void patch({ waterTarget: Math.max(0, Math.min(24, Number(e.target.value) || 0)) })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Serving Size (ml)</label>
              <input
                type="number"
                min={50}
                max={1000}
                step={25}
                value={settings.waterServingMl}
                onChange={(e) => void patch({ waterServingMl: Math.max(50, Math.min(1000, Number(e.target.value) || 250)) })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Sleep Target (hrs)</label>
              <input
                type="number"
                min={4}
                max={12}
                step={0.5}
                value={settings.sleepTarget}
                onChange={(e) => void patch({ sleepTarget: Math.max(4, Math.min(12, Number(e.target.value) || 7.5)) })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Move Goal (min)</label>
              <input
                type="number"
                min={5}
                max={240}
                step={5}
                value={settings.moveTargetMinutes}
                onChange={(e) => void patch({ moveTargetMinutes: Math.max(5, Math.min(240, Number(e.target.value) || 30)) })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Reading Goal (pages)</label>
              <input
                type="number"
                min={1}
                max={200}
                value={settings.readingTargetPages}
                onChange={(e) => void patch({ readingTargetPages: Math.max(1, Math.min(200, Number(e.target.value) || 20)) })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Exercise (sessions / wk)</label>
              <input
                type="number"
                min={1}
                max={14}
                value={settings.exerciseWeeklyTarget ?? 4}
                onChange={(e) => void patch({ exerciseWeeklyTarget: Math.max(1, Math.min(14, Number(e.target.value) || 4)) })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Preferred Bedtime (flex)</label>
              <input
                type="time"
                value={settings.sleepPreferredBedtime ?? '23:30'}
                onChange={(e) => void patch({ sleepPreferredBedtime: e.target.value })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Preferred Wake (flex)</label>
              <input
                type="time"
                value={settings.sleepPreferredWake ?? '07:30'}
                onChange={(e) => void patch({ sleepPreferredWake: e.target.value })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Week Starts On</label>
              <select
                value={settings.weekStart}
                onChange={(e) => void patch({ weekStart: Number(e.target.value) as WeekStart })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm bg-[var(--nap-bg-deep)]"
              >
                <option value={1}>Monday</option>
                <option value={0}>Sunday</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Time Format</label>
              <select
                value={settings.timeFormat}
                onChange={(e) => void patch({ timeFormat: e.target.value as TimeFormat })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm bg-[var(--nap-bg-deep)]"
              >
                <option value="12h">12-hour (7:30pm)</option>
                <option value="24h">24-hour (19:30)</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Date Format</label>
              <select
                value={settings.dateFormat}
                onChange={(e) => void patch({ dateFormat: e.target.value as DateFormat })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm bg-[var(--nap-bg-deep)]"
              >
                <option value="MMM d, yyyy">Dec 29, 2026</option>
                <option value="d MMM yyyy">29 Dec 2026</option>
                <option value="yyyy-MM-dd">2026-12-29</option>
                <option value="MM/dd/yyyy">12/29/2026</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <div>
              <div className="text-xs font-medium text-[var(--nap-text-main)]">Ambient glow</div>
              <div className="text-[11px] text-[var(--nap-text-muted)]">Atmospheric radial light across the workspace</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.ambientGlow}
              onClick={() => void patch({ ambientGlow: !settings.ambientGlow })}
              className={`relative h-6 w-11 rounded-full transition-colors cursor-pointer ${
                settings.ambientGlow ? 'bg-[var(--nap-accent)]' : 'bg-white/20'
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full transition-all ${
                  settings.ambientGlow
                    ? 'left-5.5 bg-[var(--nap-accent-ink)]'
                    : 'left-0.5 bg-white/85'
                }`}
              />
            </button>
          </div>
        </section>
      </div>

      {/* Data Management */}
      <section className="nap-card p-5">
        <h2 className="nap-card-label mb-3">Data & Backup</h2>
        <p className="text-xs text-[var(--nap-text-secondary)] mb-2">
          All habits, streaks, calendar events, goals, life-wheel scores, mind maps, notes, and Insights modules are stored locally on your computer — no account, cloud sync, or API key required.
        </p>
        <p className="text-[11px] text-[var(--nap-text-muted)] font-mono mb-4">
          {isTauri
            ? 'Desktop storage: %LOCALAPPDATA%\\com.notanotherplanner.desktop\\EBWebView (persists across restarts & app upgrades)'
            : 'Local storage: Browser IndexedDB (not_another_planner_db)'}
        </p>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="nap-glow-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs cursor-pointer"
          >
            <Download className="h-4 w-4" />
            Export JSON Backup
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--nap-accent)]/35 bg-[var(--nap-accent)]/12 px-4 py-2 text-xs font-semibold text-[var(--nap-accent-bright)] hover:bg-[var(--nap-accent)]/22 cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            Import JSON Backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setConfirmWipe(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#EAB4BF]/35 bg-[#EAB4BF]/10 px-4 py-2 text-xs font-medium text-[#F2B7C4] hover:bg-[#EAB4BF]/20 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            Wipe All Data
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmWipe}
        title="Wipe All Application Data?"
        description="This permanently removes every habit, task, calendar event, note, goal, and mind map from local storage. Export a JSON backup first if you want to keep a copy."
        confirmLabel="Wipe Everything"
        destructive
        onCancel={() => setConfirmWipe(false)}
        onConfirm={async () => {
          await clearAllUserData();
          setConfirmWipe(false);
          pushToast({ text: 'All user data cleared.', variant: 'default' });
        }}
      />
    </div>
  );
}
