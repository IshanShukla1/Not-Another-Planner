import { useRef, useState } from 'react';
import {
  Download,
  Palette,
  RotateCcw,
  Sliders,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { db } from '../../db/database';
import { clearAllUserData } from '../../db/seedData';
import { exportDatabaseToJson, importDatabaseFromJson } from '../../lib/backup';
import {
  DAY_ACCENTS,
  TIME_PALETTES,
  resolveTheme,
  type ThemePreviewOverride,
  type TimePeriod,
} from '../../lib/themeEngine';
import type { AppSettings, DateFormat, ThemeMode, TimeFormat, WeekStart } from '../../types/models';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useToast } from '../../components/ui/ToastProvider';

interface MeViewProps {
  settings: AppSettings;
  onReplayTutorial: () => void;
  themePreview: ThemePreviewOverride | null;
  onChangeThemePreview: (override: ThemePreviewOverride | null) => void;
}

const PERIOD_ORDER: TimePeriod[] = ['morning', 'afternoon', 'evening', 'night'];
const WEEK_DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Mon..Sun

export function MeView({ settings, onReplayTutorial, themePreview, onChangeThemePreview }: MeViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const { pushToast } = useToast();

  const resolvedTheme = resolveTheme(settings.themeMode ?? 'auto', new Date(), themePreview);
  const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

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
      pushToast({ text: 'Exported full JSON backup.', variant: 'success' });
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
    <div className="mx-auto max-w-5xl space-y-3">
      {/* Profile Hero */}
      <section className="nap-card-hero p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#072014]/50 border border-white/20 font-display text-3xl font-extrabold text-[#F5FAF5] uppercase">
            {displayName.slice(0, 1)}
          </div>
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-wide text-[#F5FAF5]">
              {displayName}
            </h1>
            <p className="text-xs text-[#D6F3DD]/85 mt-0.5">
              {settings.userBio || 'Personal operating system · Local-first desktop storage · v1.0.0'}
            </p>
          </div>
        </div>
        <div className="rounded-xl bg-black/25 px-4 py-2 text-right">
          <div className="text-[10px] uppercase tracking-widest text-[#C8E8D0]">Word of {settings.activeYear}</div>
          <div className="font-display text-2xl font-extrabold text-white tracking-wider">
            {settings.wordOfTheYear || 'UNSET'}
          </div>
        </div>
      </section>

      {/* Dynamic Time & Day Theme System */}
      <section className="nap-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="nap-card-label">
            <span className="nap-icon-badge">
              <Palette className="h-3 w-3" />
            </span>
            Dynamic Theme
          </div>

          <div className="inline-flex rounded-full border border-white/12 bg-black/30 p-0.5 text-xs">
            {(
              [
                { id: 'auto', label: 'Automatic' },
                { id: 'classic', label: 'Permanent Original' },
              ] as Array<{ id: ThemeMode; label: string }>
            ).map((opt) => {
              const active = (settings.themeMode ?? 'auto') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onChangeThemePreview(null);
                    void patch({ themeMode: opt.id });
                  }}
                  className={`rounded-full px-3.5 py-1 font-semibold transition-all cursor-pointer ${
                    active ? 'nap-nav-active' : 'text-[#9BAFA3] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="text-xs text-[#9BAFA3] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span>{themePreview ? 'Previewing:' : 'Active now:'}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/30 px-2.5 py-0.5 font-semibold text-[#F0F6EF]">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor: resolvedTheme.dayAccent.accentBright,
                  boxShadow: `0 0 8px ${resolvedTheme.dayAccent.accent}`,
                }}
              />
              {resolvedTheme.mode === 'classic'
                ? 'Permanent Original Emerald'
                : `${resolvedTheme.palette.label} · ${resolvedTheme.dayAccent.name} (${resolvedTheme.dayAccent.note})`}
            </span>
          </div>

          {themePreview ? (
            <button
              type="button"
              onClick={() => onChangeThemePreview(null)}
              className="rounded-full border border-white/15 bg-white/10 px-3 py-0.5 text-[11px] font-semibold text-white hover:bg-white/20 cursor-pointer"
            >
              Return to live time
            </button>
          ) : (
            <span className="text-[11px] text-[#7D9889]">Click any card or day below to preview live</span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {PERIOD_ORDER.map((pid) => {
            const p = TIME_PALETTES[pid];
            const isCurrent = resolvedTheme.period === pid && resolvedTheme.mode === 'auto';
            return (
              <button
                key={pid}
                type="button"
                onClick={() =>
                  onChangeThemePreview({
                    period: pid,
                    dow: themePreview?.dow,
                  })
                }
                className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer hover:scale-[1.02] ${
                  isCurrent ? 'border-white/55 ring-1 ring-white/30' : 'border-white/12 hover:border-white/30'
                }`}
                style={{
                  background: `linear-gradient(155deg, ${p.cardTop}, ${p.bgDeep})`,
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-base font-bold uppercase tracking-wider text-[#F5FAF5]">
                    {p.label}
                  </span>
                  {isCurrent && (
                    <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[9px] font-bold text-white">
                      {themePreview?.period === pid ? 'PREVIEW' : 'NOW'}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-[10px] text-white/65 tabular-nums">{p.range}</div>
                <div
                  className="mt-2.5 h-2 w-full rounded-full"
                  style={{ background: `linear-gradient(90deg, ${p.heroA}, ${p.heroB}, ${p.glowBottomRight})` }}
                />
                <div className="mt-1.5 text-[10px] text-white/60 leading-snug">{p.description}</div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-7 gap-1.5 pt-1">
          {WEEK_DAY_ORDER.map((dow) => {
            const d = DAY_ACCENTS[dow];
            const isToday = resolvedTheme.dayAccent.dow === dow;
            return (
              <button
                key={d.short}
                type="button"
                title={`Preview ${d.name}: ${d.note}`}
                onClick={() =>
                  onChangeThemePreview({
                    period: themePreview?.period,
                    dow,
                  })
                }
                className={`rounded-xl border px-1.5 py-2.5 text-center transition-all cursor-pointer hover:scale-[1.04] ${
                  isToday ? 'border-white/55 bg-white/12' : 'border-white/10 bg-black/25 hover:border-white/25'
                }`}
              >
                <span
                  className="mx-auto block h-3.5 w-3.5 rounded-full"
                  style={{
                    backgroundColor: d.accentBright,
                    boxShadow: `0 0 ${isToday ? 14 : 8}px ${d.accent}`,
                  }}
                />
                <div className={`mt-1.5 text-[10px] font-bold tracking-wider ${isToday ? 'text-white' : 'text-[#9BAFA3]'}`}>
                  {d.short}
                </div>
                <div className="hidden sm:block text-[9px] text-white/50 truncate mt-0.5">{d.note}</div>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Profile Card */}
        <section className="nap-card p-5 space-y-3.5">
          <div className="nap-card-label">
            <span className="nap-icon-badge">
              <User className="h-3 w-3" />
            </span>
            Profile
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-wider text-[#8DA899]">Name</label>
            <input
              value={settings.userName}
              placeholder="Enter your name"
              onChange={(e) => void patch({ userName: e.target.value })}
              className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-wider text-[#8DA899]">Bio / Focus line</label>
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
              <label className="text-[11px] uppercase tracking-wider text-[#8DA899]">Word of Year</label>
              <input
                value={settings.wordOfTheYear}
                placeholder="e.g. STEADY"
                onChange={(e) => void patch({ wordOfTheYear: e.target.value.toUpperCase() })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm font-semibold uppercase"
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[#8DA899]">Focus Year</label>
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
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#DCE9DE] hover:border-[#91F0A9]/45 hover:text-white cursor-pointer transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#91F0A9]" />
              Replay Tutorial
            </button>
          </div>
        </section>

        {/* Daily Targets & Preferences */}
        <section className="nap-card p-5 space-y-3.5">
          <div className="nap-card-label">
            <span className="nap-icon-badge">
              <Sliders className="h-3 w-3" />
            </span>
            Preferences & Targets
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[#8DA899]">Water Target (0 = unset)</label>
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
              <label className="text-[11px] uppercase tracking-wider text-[#8DA899]">Serving Size (ml)</label>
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
              <label className="text-[11px] uppercase tracking-wider text-[#8DA899]">Sleep Target (hrs)</label>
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
              <label className="text-[11px] uppercase tracking-wider text-[#8DA899]">Move Goal (min)</label>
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
              <label className="text-[11px] uppercase tracking-wider text-[#8DA899]">Reading Goal (pages)</label>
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
              <label className="text-[11px] uppercase tracking-wider text-[#8DA899]">Exercise (sessions / wk)</label>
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
              <label className="text-[11px] uppercase tracking-wider text-[#8DA899]">Preferred Bedtime (flex)</label>
              <input
                type="time"
                value={settings.sleepPreferredBedtime ?? '23:30'}
                onChange={(e) => void patch({ sleepPreferredBedtime: e.target.value })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[#8DA899]">Preferred Wake (flex)</label>
              <input
                type="time"
                value={settings.sleepPreferredWake ?? '07:30'}
                onChange={(e) => void patch({ sleepPreferredWake: e.target.value })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[#8DA899]">Week Starts On</label>
              <select
                value={settings.weekStart}
                onChange={(e) => void patch({ weekStart: Number(e.target.value) as WeekStart })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm bg-[#061610]"
              >
                <option value={1}>Monday</option>
                <option value={0}>Sunday</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[#8DA899]">Time Format</label>
              <select
                value={settings.timeFormat}
                onChange={(e) => void patch({ timeFormat: e.target.value as TimeFormat })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm bg-[#061610]"
              >
                <option value="12h">12-hour (7:30pm)</option>
                <option value="24h">24-hour (19:30)</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[#8DA899]">Date Format</label>
              <select
                value={settings.dateFormat}
                onChange={(e) => void patch({ dateFormat: e.target.value as DateFormat })}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm bg-[#061610]"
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
              <div className="text-xs font-medium text-[#E5F2E7]">Ambient emerald glow</div>
              <div className="text-[11px] text-[#7D9889]">Atmospheric radial light across the workspace</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.ambientGlow}
              onClick={() => void patch({ ambientGlow: !settings.ambientGlow })}
              className={`relative h-6 w-11 rounded-full transition-colors cursor-pointer ${
                settings.ambientGlow ? 'bg-[#55D98A]' : 'bg-white/20'
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-[#071B14] transition-transform ${
                  settings.ambientGlow ? 'left-5.5' : 'left-0.5'
                }`}
              />
            </button>
          </div>
        </section>
      </div>

      {/* Data Management */}
      <section className="nap-card p-5">
        <h2 className="nap-card-label mb-3">Data & Backup</h2>
        <p className="text-xs text-[#9BAFA3] mb-2">
          All habits, streaks, calendar events, goals, life-wheel scores, mind maps, and notes are stored locally on your computer — no account, cloud sync, or API key required.
        </p>
        <p className="text-[11px] text-[#7D9889] font-mono mb-4">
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
            className="inline-flex items-center gap-2 rounded-xl border border-[#55D98A]/35 bg-[#55D98A]/10 px-4 py-2 text-xs font-semibold text-[#91F0A9] hover:bg-[#55D98A]/20 cursor-pointer"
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
