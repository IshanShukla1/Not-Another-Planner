import { useRef, useState } from 'react';
import {
  Check,
  Clock,
  Image as ImageIcon,
  Layers,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import {
  DEFAULT_APPEARANCE_CONFIG,
  FONT_PACK_LIST,
  GLASS_LIST,
  THEME_LIST,
  TIME_OF_DAY_PROFILES,
  getTimePeriod,
  isAppearanceEqual,
  type TimePeriod,
} from '../../lib/themeEngine';
import {
  WALLPAPER_VISIBILITY_LIST,
  formatBytesCompact,
  processWallpaperFile,
  type ProcessedWallpaper,
} from '../../lib/wallpaper';
import type {
  AppearanceConfig,
  TimeOfDayIntensity,
} from '../../types/models';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useToast } from '../../components/ui/ToastProvider';

interface PersonalizationStudioProps {
  savedAppearance: AppearanceConfig;
  draftAppearance: AppearanceConfig | null;
  previewPeriod: TimePeriod | null;
  onChangeDraft: (next: AppearanceConfig | null) => void;
  onChangePreviewPeriod: (period: TimePeriod | null) => void;
  onApply: (next: AppearanceConfig) => Promise<void>;
  onCancel: () => void;
  activeWallpaperUrl: string | null;
  wallpaperMeta: { fileName: string; width: number; height: number; sizeBytes: number } | null;
  hasDraftWallpaper: boolean;
  onChangeDraftWallpaper: (next: ProcessedWallpaper | 'remove' | null) => void;
}

const PERIOD_ORDER: TimePeriod[] = ['morning', 'afternoon', 'evening', 'night'];
const INTENSITY_OPTIONS: Array<{ id: TimeOfDayIntensity; label: string; note: string }> = [
  { id: 'subtle', label: 'Subtle', note: 'Barely perceptible shift' },
  { id: 'standard', label: 'Standard', note: 'Balanced rhythm (default)' },
  { id: 'pronounced', label: 'Pronounced', note: 'Distinct atmosphere shift' },
];

export function PersonalizationStudio({
  savedAppearance,
  draftAppearance,
  previewPeriod,
  onChangeDraft,
  onChangePreviewPeriod,
  onApply,
  onCancel,
  activeWallpaperUrl,
  wallpaperMeta,
  hasDraftWallpaper,
  onChangeDraftWallpaper,
}: PersonalizationStudioProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [wpBusy, setWpBusy] = useState(false);
  const [wpError, setWpError] = useState<string | null>(null);
  const wpInputRef = useRef<HTMLInputElement | null>(null);
  const { pushToast } = useToast();

  const current = draftAppearance ?? savedAppearance;
  const isDirty =
    hasDraftWallpaper ||
    (draftAppearance !== null && !isAppearanceEqual(draftAppearance, savedAppearance));
  const isDefault =
    !activeWallpaperUrl && !hasDraftWallpaper && isAppearanceEqual(current, DEFAULT_APPEARANCE_CONFIG);
  const livePeriod = getTimePeriod(new Date());
  const activePeriod = previewPeriod ?? livePeriod;

  const handleWallpaperPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setWpError(null);
    setWpBusy(true);
    try {
      const processed = await processWallpaperFile(file);
      onChangeDraftWallpaper(processed);
      onChangeDraft({
        ...current,
        wallpaperEnabled: true,
        wallpaperVisibility: current.wallpaperVisibility ?? 'balanced',
      });
      pushToast({
        text: `Previewing wallpaper "${processed.fileName}". Click Apply to save.`,
        variant: 'success',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not load that image.';
      setWpError(msg);
      pushToast({ text: msg, variant: 'error' });
    } finally {
      setWpBusy(false);
    }
  };

  const handleRemoveWallpaper = () => {
    setWpError(null);
    onChangeDraftWallpaper('remove');
    onChangeDraft({
      ...current,
      wallpaperEnabled: false,
    });
  };

  const update = (patch: Partial<AppearanceConfig>) => {
    const next: AppearanceConfig = { ...current, ...patch };
    if (isAppearanceEqual(next, savedAppearance) && previewPeriod === null) {
      onChangeDraft(null);
    } else {
      onChangeDraft(next);
    }
  };

  const handleApply = async () => {
    await onApply(current);
    pushToast({ text: 'Appearance saved.', variant: 'success' });
  };

  const handleCancel = () => {
    onCancel();
    pushToast({ text: 'Unsaved appearance changes discarded.', variant: 'default' });
  };

  const handleReset = async () => {
    setConfirmReset(false);
    setWpError(null);
    onChangeDraftWallpaper('remove');
    await onApply({ ...DEFAULT_APPEARANCE_CONFIG, wallpaperEnabled: false, wallpaperVisibility: 'balanced' });
    pushToast({ text: 'Restored original default appearance.', variant: 'success' });
  };

  return (
    <section className="nap-card p-5 sm:p-6 space-y-6">
      {/* Studio Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="nap-icon-badge h-7 w-7">
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </span>
            <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--nap-text-main)]">
              Personalization Studio
            </h2>
            {isDirty && (
              <span className="rounded-full border border-[var(--nap-accent-bright)]/45 bg-[var(--nap-accent)]/18 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--nap-accent-bright)]">
                Unsaved preview
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--nap-text-secondary)]">
            Every change previews live across the entire workspace. Save with Apply or discard with Cancel.
          </p>
        </div>

        <button
          type="button"
          disabled={isDefault && !isDirty}
          onClick={() => setConfirmReset(true)}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[var(--nap-text-secondary)] hover:border-white/25 hover:text-[var(--nap-text-main)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to Default
        </button>
      </div>

      {/* 1. Appearance Themes (7 curated dark-mode families) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="nap-card-label">
            <Palette className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />
            Appearance Themes
          </div>
          <span className="text-[11px] text-[var(--nap-text-muted)]">7 curated dark palettes</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {THEME_LIST.map((t) => {
            const active = current.themeId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={active}
                onClick={() => update({ themeId: t.id })}
                className={`group relative flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-white/60 ring-1 ring-white/30 scale-[1.01]'
                    : 'border-white/10 hover:border-white/28 hover:bg-white/[0.02]'
                }`}
                style={{
                  background: `linear-gradient(155deg, ${t.swatches[0]}, ${t.bgDeep})`,
                }}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-1.5">
                    {t.swatches.map((hex, i) => (
                      <span
                        key={i}
                        className="h-4 w-4 rounded-full border border-white/20"
                        style={{
                          backgroundColor: hex,
                          boxShadow: i === 2 && active ? `0 0 12px ${hex}` : undefined,
                        }}
                      />
                    ))}
                  </div>
                  {active ? (
                    <span
                      className="flex h-5 w-5 items-center justify-center rounded-full"
                      style={{ backgroundColor: t.accentBright, color: t.accentInk }}
                    >
                      <Check className="h-3 w-3 stroke-[3]" />
                    </span>
                  ) : t.isDefault ? (
                    <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white/70">
                      Original
                    </span>
                  ) : null}
                </div>

                {/* Mini surface gradient bar */}
                <div
                  className="mb-2.5 h-2 w-full rounded-full overflow-hidden"
                  style={{
                    background: `linear-gradient(90deg, ${t.heroA}, ${t.heroB}, ${t.accentBright})`,
                  }}
                />

                <div>
                  <div className="text-xs font-semibold text-white">{t.name}</div>
                  <div className="mt-0.5 text-[10px] leading-snug text-white/60">{t.tagline}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Typography — Four Curated Offline Font Packs */}
      <div className="space-y-3 border-t border-white/[0.08] pt-5">
        <div className="flex items-center justify-between gap-2">
          <div className="nap-card-label">
            <Type className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />
            Typography
          </div>
          <span className="text-[11px] text-[var(--nap-text-muted)]">4 bundled offline font packs (OFL)</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {FONT_PACK_LIST.map((fp) => {
            const active = current.fontPackId === fp.id;
            return (
              <button
                key={fp.id}
                type="button"
                aria-pressed={active}
                onClick={() => update({ fontPackId: fp.id })}
                className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--nap-accent-bright)]/65 bg-[var(--nap-accent)]/12 ring-1 ring-[var(--nap-accent-bright)]/25'
                    : 'border-white/10 bg-black/25 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold text-[var(--nap-text-main)]">{fp.name}</span>
                  {active ? (
                    <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[var(--nap-accent-bright)] text-[var(--nap-accent-ink)]">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  ) : fp.isDefault ? (
                    <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-white/65">
                      Default
                    </span>
                  ) : null}
                </div>

                {/* Live typographic specimen in the pack's own fonts */}
                <div className="my-1.5 rounded-xl border border-white/[0.07] bg-black/30 px-3 py-2.5">
                  <div
                    className="text-lg xl:text-[21px] font-bold leading-none text-[var(--nap-text-main)] tabular-nums whitespace-nowrap"
                    style={{
                      fontFamily: fp.fontDisplay,
                      letterSpacing: fp.displayTracking,
                    }}
                  >
                    DEC 29 · 2027
                  </div>
                  <div
                    className="mt-1.5 text-[11px] text-[var(--nap-text-secondary)]"
                    style={{ fontFamily: fp.fontSans }}
                  >
                    Stay steady. 15–20 min daily.
                  </div>
                </div>

                <div className="mt-2">
                  <div className="text-[10px] font-medium text-[var(--nap-accent-bright)]">
                    {fp.displayLabel} + {fp.bodyLabel}
                  </div>
                  <div className="mt-0.5 text-[10px] leading-snug text-[var(--nap-text-muted)]">
                    {fp.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Glass Effects & 4. Time-of-Day Appearance side by side on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 border-t border-white/[0.08] pt-5">
        {/* Glass Effect Intensity */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="nap-card-label">
              <Layers className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />
              Glass Effects
            </div>
            <span className="text-[11px] text-[var(--nap-text-muted)]">Coordinated translucency</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {GLASS_LIST.map((g) => {
              const active = current.glassIntensity === g.id;
              const isLiquid = g.id === 'liquid';
              const isPure = g.id === 'pure';
              return (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({ glassIntensity: g.id })}
                  className={`relative overflow-hidden rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[var(--nap-accent-bright)]/70 ring-1 ring-[var(--nap-accent-bright)]/30'
                      : 'border-white/10 hover:border-white/25'
                  }`}
                  style={{
                    background:
                      'radial-gradient(circle at 20% 20%, rgba(var(--nap-accent-rgb), 0.42), transparent 72%), rgba(0, 0, 0, 0.35)',
                  }}
                >
                  {/* Visual glass layer demonstration */}
                  <div
                    className="mb-2.5 h-10 rounded-xl border p-2 flex items-center justify-between"
                    style={{
                      background: isPure
                        ? 'linear-gradient(135deg, rgba(255,255,255,0.28) 0%, rgba(165,235,255,0.08) 38%, rgba(255,185,235,0.08) 72%, rgba(255,255,255,0.14) 100%)'
                        : isLiquid
                          ? 'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 40%, rgba(255,255,255,0.08) 100%)'
                          : undefined,
                      backgroundColor: isPure
                        ? 'rgba(255, 255, 255, 0.03)'
                        : isLiquid
                          ? 'rgba(255, 255, 255, 0.04)'
                          : `rgba(255, 255, 255, ${0.03 + (1 - g.cardTopAlpha) * 0.25})`,
                      borderColor: isPure
                        ? 'rgba(255, 255, 255, 0.52)'
                        : isLiquid
                          ? 'rgba(255, 255, 255, 0.42)'
                          : `rgba(255, 255, 255, ${g.borderAlpha + 0.08})`,
                      backdropFilter: isPure ? 'blur(2px) saturate(185%)' : `blur(${g.blurPx}px)`,
                      boxShadow: isPure
                        ? 'inset 0 1.5px 0 rgba(255,255,255,0.88), inset 1.5px 0 0 rgba(165,235,255,0.52), inset -1.5px 0 0 rgba(255,185,235,0.42), inset 0 -1px 0 rgba(255,255,255,0.24)'
                        : isLiquid
                          ? 'inset 0 1px 0 rgba(255,255,255,0.68), inset 1px 0 0 rgba(255,255,255,0.34), inset 0 -1px 0 rgba(255,255,255,0.16)'
                          : `inset 0 1px 0 rgba(255,255,255,${g.specularAlpha + 0.08})`,
                    }}
                  >
                    <span className="h-1.5 w-8 rounded-full bg-white/55" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[var(--nap-accent-bright)]" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--nap-text-main)]">{g.name}</span>
                    {active && <Check className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />}
                  </div>
                  <p className="mt-1 text-[10px] leading-snug text-[var(--nap-text-muted)]">
                    {g.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Time-of-Day Appearance */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="nap-card-label">
              <Clock className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />
              Time-of-Day Appearance
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={current.timeOfDayEnabled}
              aria-label="Enable time-of-day appearance"
              onClick={() => {
                const nextEnabled = !current.timeOfDayEnabled;
                if (!nextEnabled) onChangePreviewPeriod(null);
                update({ timeOfDayEnabled: nextEnabled });
              }}
              className={`relative h-6 w-11 rounded-full transition-colors cursor-pointer ${
                current.timeOfDayEnabled ? 'bg-[var(--nap-accent)]' : 'bg-white/20'
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full transition-all ${
                  current.timeOfDayEnabled
                    ? 'left-5.5 bg-[var(--nap-accent-ink)]'
                    : 'left-0.5 bg-white/85'
                }`}
              />
            </button>
          </div>

          <p className="text-[11px] text-[var(--nap-text-secondary)]">
            {current.timeOfDayEnabled
              ? `Adapts depth, warmth, and glow around your selected theme throughout the day. Currently ${TIME_OF_DAY_PROFILES[activePeriod].label.toLowerCase()}.`
              : 'Time-of-day adaptation is off. Your chosen theme remains completely steady all day.'}
          </p>

          <div
            className={`space-y-3 transition-opacity ${
              current.timeOfDayEnabled ? 'opacity-100' : 'opacity-45 pointer-events-none'
            }`}
          >
            {/* 3 Intensity Levels */}
            <div className="grid grid-cols-3 gap-2">
              {INTENSITY_OPTIONS.map((opt) => {
                const active = current.timeOfDayIntensity === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!current.timeOfDayEnabled}
                    aria-pressed={active}
                    onClick={() => update({ timeOfDayIntensity: opt.id })}
                    className={`rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[var(--nap-accent-bright)]/65 bg-[var(--nap-accent)]/15'
                        : 'border-white/10 bg-black/25 hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[var(--nap-text-main)]">{opt.label}</div>
                    <div className="text-[10px] text-[var(--nap-text-muted)]">{opt.note}</div>
                  </button>
                );
              })}
            </div>

            {/* Interactive period preview chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] uppercase tracking-wider text-[var(--nap-text-muted)] mr-1">
                Preview:
              </span>
              {PERIOD_ORDER.map((pid) => {
                const prof = TIME_OF_DAY_PROFILES[pid];
                const isActive = activePeriod === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    disabled={!current.timeOfDayEnabled}
                    onClick={() => onChangePreviewPeriod(pid === livePeriod ? null : pid)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'nap-nav-active font-semibold'
                        : 'border border-white/10 bg-white/[0.03] text-[var(--nap-text-secondary)] hover:text-[var(--nap-text-main)]'
                    }`}
                    title={prof.range}
                  >
                    {prof.label}
                    {pid === livePeriod ? ' · Now' : ''}
                  </button>
                );
              })}
              {previewPeriod !== null && (
                <button
                  type="button"
                  onClick={() => onChangePreviewPeriod(null)}
                  className="ml-1 text-[11px] text-[var(--nap-accent-bright)] hover:underline cursor-pointer"
                >
                  Use live time
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 5. Custom Local Wallpaper */}
      <div className="space-y-3 border-t border-white/[0.08] pt-5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="nap-card-label">
            <ImageIcon className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />
            Wallpaper
          </div>
          <span className="text-[11px] text-[var(--nap-text-muted)]">
            Stored locally · JPG, PNG, WebP · dark glass preserved
          </span>
        </div>

        <input
          ref={wpInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => void handleWallpaperPick(e)}
          className="sr-only"
          aria-label="Upload custom wallpaper image"
        />

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 rounded-2xl border border-white/10 bg-black/25 p-4">
          <div className="md:col-span-5">
            <div className="relative h-32 w-full overflow-hidden rounded-xl border border-white/12 bg-[var(--nap-bg-deep)] flex items-center justify-center">
              {activeWallpaperUrl ? (
                <>
                  <img
                    src={activeWallpaperUrl}
                    alt="Selected wallpaper preview"
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <span className="absolute bottom-2 left-2.5 right-2.5 truncate text-[11px] font-medium text-white/90">
                    {wallpaperMeta?.fileName ?? 'Custom wallpaper'}
                  </span>
                </>
              ) : (
                <div className="text-center space-y-1 px-4">
                  <ImageIcon className="h-5 w-5 mx-auto text-[var(--nap-text-muted)]" />
                  <div className="text-[11px] text-[var(--nap-text-muted)]">
                    Original dark atmospheric canvas
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="md:col-span-7 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={wpBusy}
                  onClick={() => wpInputRef.current?.click()}
                  className="nap-glow-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs cursor-pointer disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {activeWallpaperUrl ? 'Replace Wallpaper' : 'Upload Wallpaper'}
                </button>
                {activeWallpaperUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveWallpaper}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--nap-text-secondary)] hover:border-[#EAB4BF]/45 hover:text-[#EAB4BF] cursor-pointer transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Restore Original Background
                  </button>
                )}
              </div>
              {wallpaperMeta && (
                <p className="text-[11px] text-[var(--nap-text-muted)] tabular-nums">
                  {wallpaperMeta.width}×{wallpaperMeta.height}px · {formatBytesCompact(wallpaperMeta.sizeBytes)}
                </p>
              )}
              {wpError && (
                <p className="text-[11px] text-[#FF94A8]">{wpError}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--nap-text-muted)]">
                Visibility (preserves contrast)
              </div>
              <div className="grid grid-cols-3 gap-2">
                {WALLPAPER_VISIBILITY_LIST.map((preset) => {
                  const selected = (current.wallpaperVisibility ?? 'balanced') === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={!activeWallpaperUrl}
                      aria-pressed={selected}
                      onClick={() =>
                        update({
                          wallpaperEnabled: true,
                          wallpaperVisibility: preset.id,
                        })
                      }
                      className={`rounded-xl border px-2.5 py-2 text-left transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        selected
                          ? 'border-[var(--nap-accent-bright)]/65 bg-[var(--nap-accent)]/15'
                          : 'border-white/10 bg-black/25 hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-semibold text-[var(--nap-text-main)]">{preset.label}</div>
                      <div className="text-[10px] text-[var(--nap-text-muted)] line-clamp-1">{preset.description}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Explicit Apply / Cancel Action Bar (sticky feel when unsaved changes exist) */}
      {(isDirty || previewPeriod !== null) && (
        <div className="sticky bottom-3 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--nap-accent-bright)]/40 bg-[var(--nap-bg-modal)]/95 backdrop-blur-xl px-4 py-3 shadow-[0_14px_40px_rgba(0,0,0,0.85)]">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--nap-text-main)]">
            <span className="h-2 w-2 rounded-full bg-[var(--nap-accent-bright)] shadow-[0_0_8px_var(--nap-accent)]" />
            {isDirty ? 'You have unsaved appearance changes.' : 'Previewing time-of-day appearance.'}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold text-[var(--nap-text-main)] hover:bg-white/10 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleApply()}
              className="nap-glow-btn inline-flex items-center gap-1 rounded-xl px-4 py-1.5 text-xs cursor-pointer"
            >
              <Check className="h-3.5 w-3.5 stroke-[2.8]" />
              Apply
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmReset}
        title="Reset Appearance to Default?"
        description="This restores only the original v1.0.0 appearance settings (Forest Emerald, Neo Classic typography, Balanced glass, Standard time-of-day). All tasks, goals, calendar events, notes, and profile data remain untouched."
        confirmLabel="Reset Appearance"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => void handleReset()}
      />
    </section>
  );
}
