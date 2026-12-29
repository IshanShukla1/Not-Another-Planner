import type {
  AppearanceConfig,
  AppearanceThemeId,
  AppSettings,
  FontPackId,
  GlassIntensity,
  ThemeMode,
  TimeOfDayIntensity,
} from '../types/models';

export type TimePeriod = 'morning' | 'afternoon' | 'evening' | 'night';

export interface AppearanceTheme {
  id: AppearanceThemeId;
  name: string;
  tagline: string;
  isDefault?: boolean;
  swatches: [string, string, string]; // [surface, hero, accent]
  bgDeep: string;
  bgCanvas: string;
  bgModal: string;
  headerRgb: string;
  cardTopRgb: string;
  cardBottomRgb: string;
  cardBorderRgb: string;
  glowTlRgb: string;
  glowBrRgb: string;
  glowCenterRgb: string;
  heroA: string;
  heroB: string;
  heroC: string;
  heroD: string;
  heroBorderRgb: string;
  accent: string;
  accentBright: string;
  accentRgb: string;
  accentSoft: string;
  accentInk: string;
  textMain: string;
  textSecondary: string;
  textMuted: string;
  heatmap: [string, string, string, string, string];
  nodeFill: string;
  rootNodeGrad: [string, string, string];
  rootNodeInk: string;
}

export interface FontPack {
  id: FontPackId;
  name: string;
  description: string;
  isDefault?: boolean;
  displayLabel: string;
  bodyLabel: string;
  fontDisplay: string;
  fontSans: string;
  displayTracking: string;
  displayScale: number;
  labelTracking: string;
}

export interface GlassPreset {
  id: GlassIntensity;
  name: string;
  description: string;
  cardTopAlpha: number;
  cardBottomAlpha: number;
  headerAlpha: number;
  blurPx: number;
  borderAlpha: number;
  borderHoverAlpha: number;
  specularAlpha: number;
  shadowAlpha: number;
  glowMultiplier: number;
}

export interface TimeOfDayProfile {
  id: TimePeriod;
  label: string;
  range: string;
  description: string;
  overlayColor: string; // tinted atmospheric veil blended gently over backdrop
  overlayAlpha: number;
  brightnessShift: number; // additive multiplier around 1.0
  glowShift: number; // additive multiplier around 1.0
}

export interface DayAccentNote {
  dow: number; // 0=Sun..6=Sat
  name: string;
  short: string;
  note: string;
  dotColor: string;
}

export const DEFAULT_APPEARANCE_CONFIG: AppearanceConfig = {
  themeId: 'emerald',
  fontPackId: 'neo-classic',
  glassIntensity: 'pure',
  timeOfDayEnabled: true,
  timeOfDayIntensity: 'standard',
  wallpaperEnabled: false,
  wallpaperVisibility: 'balanced',
};

export const APPEARANCE_THEMES: Record<AppearanceThemeId, AppearanceTheme> = {
  emerald: {
    id: 'emerald',
    name: 'Forest Emerald',
    tagline: 'Original signature botanical dark glass.',
    isDefault: true,
    swatches: ['#0c241b', '#2b8a52', '#91f0a9'],
    bgDeep: '#04100b',
    bgCanvas: '#061510',
    bgModal: '#0b2018',
    headerRgb: '6, 21, 16',
    cardTopRgb: '16, 42, 32',
    cardBottomRgb: '9, 25, 19',
    cardBorderRgb: '124, 210, 156',
    glowTlRgb: '72, 204, 118',
    glowBrRgb: '52, 184, 120',
    glowCenterRgb: '85, 217, 138',
    heroA: 'rgba(92, 224, 136, 0.52)',
    heroB: 'rgba(40, 148, 84, 0.42)',
    heroC: 'rgba(15, 56, 36, 0.86)',
    heroD: 'rgba(9, 32, 22, 0.96)',
    heroBorderRgb: '145, 240, 169',
    accent: '#55d98a',
    accentBright: '#91f0a9',
    accentRgb: '85, 217, 138',
    accentSoft: '#d8f9e1',
    accentInk: '#061a11',
    textMain: '#f0f6ef',
    textSecondary: '#9cb3a5',
    textMuted: '#698374',
    heatmap: ['rgba(29, 50, 40, 0.72)', '#2c6140', '#3f9158', '#67d88a', '#dcfce3'],
    nodeFill: 'rgba(11, 34, 25, 0.92)',
    rootNodeGrad: ['#f7fcf7', '#e5fbe9', '#b7f2c7'],
    rootNodeInk: '#072015',
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight Sapphire',
    tagline: 'Deep celestial navy with crisp cerulean light.',
    swatches: ['#0f1c34', '#2d62b5', '#8cc5ff'],
    bgDeep: '#050912',
    bgCanvas: '#070d1a',
    bgModal: '#0d1629',
    headerRgb: '7, 13, 26',
    cardTopRgb: '17, 30, 54',
    cardBottomRgb: '10, 18, 34',
    cardBorderRgb: '120, 174, 248',
    glowTlRgb: '64, 136, 245',
    glowBrRgb: '86, 108, 240',
    glowCenterRgb: '82, 164, 248',
    heroA: 'rgba(84, 162, 252, 0.50)',
    heroB: 'rgba(42, 92, 188, 0.42)',
    heroC: 'rgba(18, 38, 82, 0.88)',
    heroD: 'rgba(10, 19, 44, 0.96)',
    heroBorderRgb: '140, 197, 255',
    accent: '#52a4f8',
    accentBright: '#95cbff',
    accentRgb: '82, 164, 248',
    accentSoft: '#dceeff',
    accentInk: '#071426',
    textMain: '#eef3fb',
    textSecondary: '#9eb0cc',
    textMuted: '#687b99',
    heatmap: ['rgba(28, 42, 68, 0.72)', '#264b7e', '#3671bd', '#66aaf9', '#dcedff'],
    nodeFill: 'rgba(12, 24, 44, 0.92)',
    rootNodeGrad: ['#f5f9ff', '#dfeeff', '#b2d6ff'],
    rootNodeInk: '#08182e',
  },
  violet: {
    id: 'violet',
    name: 'Deep Violet',
    tagline: 'Velvet aubergine obsidian with muted amethyst glow.',
    swatches: ['#1d1430', '#6944aa', '#cab7ff'],
    bgDeep: '#090612',
    bgCanvas: '#0e0a1a',
    bgModal: '#161028',
    headerRgb: '14, 10, 26',
    cardTopRgb: '31, 22, 50',
    cardBottomRgb: '18, 13, 31',
    cardBorderRgb: '180, 150, 245',
    glowTlRgb: '148, 102, 238',
    glowBrRgb: '198, 112, 182',
    glowCenterRgb: '159, 126, 242',
    heroA: 'rgba(170, 134, 250, 0.48)',
    heroB: 'rgba(104, 62, 178, 0.44)',
    heroC: 'rgba(42, 24, 78, 0.88)',
    heroD: 'rgba(21, 13, 40, 0.96)',
    heroBorderRgb: '202, 183, 255',
    accent: '#9f7ef2',
    accentBright: '#cab7ff',
    accentRgb: '159, 126, 242',
    accentSoft: '#ece5ff',
    accentInk: '#160b2e',
    textMain: '#f4f0fa',
    textSecondary: '#b2a4c9',
    textMuted: '#7c6e94',
    heatmap: ['rgba(44, 34, 64, 0.72)', '#4c357c', '#6e4bb0', '#9f7ef2', '#e8e0ff'],
    nodeFill: 'rgba(24, 16, 40, 0.92)',
    rootNodeGrad: ['#faf8ff', '#ece4ff', '#ccbaff'],
    rootNodeInk: '#180c30',
  },
  burgundy: {
    id: 'burgundy',
    name: 'Burgundy Wine',
    tagline: 'Tailored oxblood charcoal with warm dusty rose.',
    swatches: ['#2a131b', '#8e3652', '#f4a4b9'],
    bgDeep: '#0d0608',
    bgCanvas: '#14090d',
    bgModal: '#200f15',
    headerRgb: '20, 9, 13',
    cardTopRgb: '44, 20, 29',
    cardBottomRgb: '25, 11, 17',
    cardBorderRgb: '232, 146, 170',
    glowTlRgb: '204, 86, 122',
    glowBrRgb: '188, 108, 92',
    glowCenterRgb: '222, 108, 138',
    heroA: 'rgba(226, 108, 142, 0.48)',
    heroB: 'rgba(138, 46, 76, 0.44)',
    heroC: 'rgba(66, 22, 38, 0.88)',
    heroD: 'rgba(34, 12, 20, 0.96)',
    heroBorderRgb: '246, 169, 189',
    accent: '#de6c8a',
    accentBright: '#f6a9bd',
    accentRgb: '222, 108, 138',
    accentSoft: '#ffe3ea',
    accentInk: '#260812',
    textMain: '#faf0f3',
    textSecondary: '#c7a4ae',
    textMuted: '#8d6c76',
    heatmap: ['rgba(58, 30, 40, 0.72)', '#6c2b41', '#9f3e5f', '#de6c8a', '#ffdbe5'],
    nodeFill: 'rgba(36, 16, 24, 0.92)',
    rootNodeGrad: ['#fff7f9', '#ffe1ea', '#f7b6c8'],
    rootNodeInk: '#290a14',
  },
  graphite: {
    id: 'graphite',
    name: 'Graphite Monochrome',
    tagline: 'Architectural zinc obsidian with brushed platinum.',
    swatches: ['#1d2024', '#50565f', '#dfe3e8'],
    bgDeep: '#090a0c',
    bgCanvas: '#0e1013',
    bgModal: '#17191d',
    headerRgb: '14, 16, 19',
    cardTopRgb: '30, 33, 38',
    cardBottomRgb: '17, 19, 23',
    cardBorderRgb: '198, 206, 218',
    glowTlRgb: '176, 184, 196',
    glowBrRgb: '116, 126, 140',
    glowCenterRgb: '188, 196, 208',
    heroA: 'rgba(202, 210, 222, 0.34)',
    heroB: 'rgba(98, 106, 118, 0.38)',
    heroC: 'rgba(38, 42, 48, 0.90)',
    heroD: 'rgba(20, 22, 26, 0.97)',
    heroBorderRgb: '218, 224, 232',
    accent: '#c5cbd4',
    accentBright: '#eef0f3',
    accentRgb: '197, 203, 212',
    accentSoft: '#f2f4f7',
    accentInk: '#111317',
    textMain: '#f2f3f5',
    textSecondary: '#aeb4bd',
    textMuted: '#787f8a',
    heatmap: ['rgba(44, 48, 54, 0.72)', '#4c525b', '#767e8a', '#b6bcc6', '#f0f2f5'],
    nodeFill: 'rgba(24, 26, 30, 0.94)',
    rootNodeGrad: ['#ffffff', '#eceef1', '#cfd4dc'],
    rootNodeInk: '#111317',
  },
  amber: {
    id: 'amber',
    name: 'Amber Bronze',
    tagline: 'Warm dark espresso infused with burnished gold.',
    swatches: ['#281d10', '#966622', '#f7cf80'],
    bgDeep: '#0d0904',
    bgCanvas: '#130e07',
    bgModal: '#1e160c',
    headerRgb: '19, 14, 7',
    cardTopRgb: '42, 31, 18',
    cardBottomRgb: '24, 17, 10',
    cardBorderRgb: '238, 190, 108',
    glowTlRgb: '230, 166, 62',
    glowBrRgb: '196, 114, 58',
    glowCenterRgb: '229, 166, 62',
    heroA: 'rgba(242, 184, 78, 0.48)',
    heroB: 'rgba(156, 98, 30, 0.42)',
    heroC: 'rgba(64, 42, 16, 0.88)',
    heroD: 'rgba(30, 20, 9, 0.96)',
    heroBorderRgb: '248, 207, 128',
    accent: '#e5a63e',
    accentBright: '#f8cf80',
    accentRgb: '229, 166, 62',
    accentSoft: '#fff0cf',
    accentInk: '#211505',
    textMain: '#faf5ea',
    textSecondary: '#c7b597',
    textMuted: '#8f7d60',
    heatmap: ['rgba(54, 42, 24, 0.72)', '#6b4d1f', '#a6742a', '#e5a63e', '#ffecc4'],
    nodeFill: 'rgba(34, 24, 13, 0.92)',
    rootNodeGrad: ['#fffcf4', '#ffefc8', '#f6cd7a'],
    rootNodeInk: '#241706',
  },
  teal: {
    id: 'teal',
    name: 'Arctic Teal',
    tagline: 'Glacial deep-fjord slate with serene seafoam.',
    swatches: ['#0c2529', '#1f7f82', '#85e9e4'],
    bgDeep: '#040d0f',
    bgCanvas: '#061316',
    bgModal: '#0c2024',
    headerRgb: '6, 19, 22',
    cardTopRgb: '15, 39, 44',
    cardBottomRgb: '9, 24, 27',
    cardBorderRgb: '104, 208, 208',
    glowTlRgb: '52, 201, 195',
    glowBrRgb: '48, 148, 188',
    glowCenterRgb: '52, 201, 195',
    heroA: 'rgba(72, 214, 208, 0.48)',
    heroB: 'rgba(28, 126, 138, 0.44)',
    heroC: 'rgba(13, 52, 58, 0.88)',
    heroD: 'rgba(8, 29, 33, 0.96)',
    heroBorderRgb: '133, 233, 228',
    accent: '#34c9c3',
    accentBright: '#85e9e4',
    accentRgb: '52, 201, 195',
    accentSoft: '#d7fbf9',
    accentInk: '#051d1e',
    textMain: '#edf8f8',
    textSecondary: '#98b8b9',
    textMuted: '#628284',
    heatmap: ['rgba(24, 48, 52, 0.72)', '#1e5d61', '#2c8e92', '#4fd4ce', '#d5fbf9'],
    nodeFill: 'rgba(10, 32, 36, 0.92)',
    rootNodeGrad: ['#f3ffff', '#d9fafa', '#9ee8e4'],
    rootNodeInk: '#052122',
  },
};

export const THEME_LIST: AppearanceTheme[] = [
  APPEARANCE_THEMES.emerald,
  APPEARANCE_THEMES.midnight,
  APPEARANCE_THEMES.violet,
  APPEARANCE_THEMES.burgundy,
  APPEARANCE_THEMES.graphite,
  APPEARANCE_THEMES.amber,
  APPEARANCE_THEMES.teal,
];

export const FONT_PACKS: Record<FontPackId, FontPack> = {
  'neo-classic': {
    id: 'neo-classic',
    name: 'Neo Classic',
    description: 'Tight condensed display paired with crisp UI sans. Original identity.',
    isDefault: true,
    displayLabel: 'Barlow Condensed',
    bodyLabel: 'Inter',
    fontDisplay: '"Barlow Condensed", "Inter", system-ui, sans-serif',
    fontSans: '"Inter", system-ui, -apple-system, sans-serif',
    displayTracking: '0.04em',
    displayScale: 1,
    labelTracking: '0.11em',
  },
  'modern-geometric': {
    id: 'modern-geometric',
    name: 'Modern Geometric',
    description: 'Clean architectural headings with calm humanist body copy.',
    displayLabel: 'Space Grotesk',
    bodyLabel: 'DM Sans',
    fontDisplay: '"Space Grotesk", "DM Sans", system-ui, sans-serif',
    fontSans: '"DM Sans", system-ui, -apple-system, sans-serif',
    displayTracking: '-0.02em',
    displayScale: 0.84,
    labelTracking: '0.09em',
  },
  'editorial-calm': {
    id: 'editorial-calm',
    name: 'Editorial Calm',
    description: 'Warm expressive serif headings balanced by neutral readable sans.',
    displayLabel: 'Fraunces',
    bodyLabel: 'Inter',
    fontDisplay: '"Fraunces Variable", "Georgia", serif',
    fontSans: '"Inter", system-ui, -apple-system, sans-serif',
    displayTracking: '-0.01em',
    displayScale: 0.82,
    labelTracking: '0.08em',
  },
  'precision-tech': {
    id: 'precision-tech',
    name: 'Precision Tech',
    description: 'Crisp technical monospace headings & numbers with smooth DM Sans prose.',
    displayLabel: 'JetBrains Mono',
    bodyLabel: 'DM Sans',
    fontDisplay: '"JetBrains Mono", ui-monospace, monospace',
    fontSans: '"DM Sans", system-ui, -apple-system, sans-serif',
    displayTracking: '-0.03em',
    displayScale: 0.78,
    labelTracking: '0.08em',
  },
};

export const FONT_PACK_LIST: FontPack[] = [
  FONT_PACKS['neo-classic'],
  FONT_PACKS['modern-geometric'],
  FONT_PACKS['editorial-calm'],
  FONT_PACKS['precision-tech'],
];

export const GLASS_PRESETS: Record<GlassIntensity, GlassPreset> = {
  subtle: {
    id: 'subtle',
    name: 'Subtle',
    description: 'Higher opacity, softer blur, restrained borders & calm glow.',
    cardTopAlpha: 0.95,
    cardBottomAlpha: 0.98,
    headerAlpha: 0.94,
    blurPx: 8,
    borderAlpha: 0.12,
    borderHoverAlpha: 0.22,
    specularAlpha: 0.035,
    shadowAlpha: 0.65,
    glowMultiplier: 0.48,
  },
  pure: {
    id: 'pure',
    name: 'Pure Glass',
    description: 'Vibrant glossy clear glass with strong optical edge refraction & prism rims.',
    cardTopAlpha: 0.16,
    cardBottomAlpha: 0.28,
    headerAlpha: 0.24,
    blurPx: 2,
    borderAlpha: 0.42,
    borderHoverAlpha: 0.68,
    specularAlpha: 0.40,
    shadowAlpha: 0.58,
    glowMultiplier: 1.25,
  },
  rich: {
    id: 'rich',
    name: 'Rich',
    description: 'Deeper translucency, stronger blur, luminous rims & elevated glow.',
    cardTopAlpha: 0.68,
    cardBottomAlpha: 0.80,
    headerAlpha: 0.72,
    blurPx: 24,
    borderAlpha: 0.29,
    borderHoverAlpha: 0.44,
    specularAlpha: 0.15,
    shadowAlpha: 0.94,
    glowMultiplier: 1.45,
  },
  liquid: {
    id: 'liquid',
    name: 'Liquid Glass',
    description: 'Crystal-clear Apple-inspired tablets with crisp edge reflections, not foggy.',
    cardTopAlpha: 0.34,
    cardBottomAlpha: 0.48,
    headerAlpha: 0.42,
    blurPx: 5,
    borderAlpha: 0.36,
    borderHoverAlpha: 0.56,
    specularAlpha: 0.30,
    shadowAlpha: 0.62,
    glowMultiplier: 1.15,
  },
};

export const GLASS_LIST: GlassPreset[] = [
  GLASS_PRESETS.subtle,
  GLASS_PRESETS.pure,
  GLASS_PRESETS.rich,
  GLASS_PRESETS.liquid,
];

export const TIME_OF_DAY_PROFILES: Record<TimePeriod, TimeOfDayProfile> = {
  morning: {
    id: 'morning',
    label: 'Morning',
    range: '05:00 – 11:59',
    description: 'Gentle sunlit lift & fresh morning clarity.',
    overlayColor: '255, 224, 168',
    overlayAlpha: 0.055,
    brightnessShift: 0.05,
    glowShift: 0.18,
  },
  afternoon: {
    id: 'afternoon',
    label: 'Afternoon',
    range: '12:00 – 16:59',
    description: 'Balanced daylight expression of your chosen theme.',
    overlayColor: '255, 255, 255',
    overlayAlpha: 0.0,
    brightnessShift: 0.0,
    glowShift: 0.0,
  },
  evening: {
    id: 'evening',
    label: 'Evening',
    range: '17:00 – 20:59',
    description: 'Warmer dusk depth & softer ambient atmosphere.',
    overlayColor: '214, 138, 178',
    overlayAlpha: 0.06,
    brightnessShift: -0.04,
    glowShift: -0.06,
  },
  night: {
    id: 'night',
    label: 'Night',
    range: '21:00 – 04:59',
    description: 'Deeper low-glare backdrop for comfortable night use.',
    overlayColor: '2, 6, 14',
    overlayAlpha: 0.28,
    brightnessShift: -0.10,
    glowShift: -0.28,
  },
};

export const TIME_OF_DAY_INTENSITY_MULT: Record<TimeOfDayIntensity, number> = {
  subtle: 0.45,
  standard: 1.0,
  pronounced: 1.6,
};

export const DAY_ACCENTS: DayAccentNote[] = [
  { dow: 0, name: 'Sunday', short: 'SUN', note: 'Rest & reset', dotColor: '#86efac' },
  { dow: 1, name: 'Monday', short: 'MON', note: 'Fresh momentum', dotColor: '#38d989' },
  { dow: 2, name: 'Tuesday', short: 'TUE', note: 'Deep focus', dotColor: '#38bdf8' },
  { dow: 3, name: 'Wednesday', short: 'WED', note: 'Steady flow', dotColor: '#a78bfa' },
  { dow: 4, name: 'Thursday', short: 'THU', note: 'Clear pace', dotColor: '#2dd4bf' },
  { dow: 5, name: 'Friday', short: 'FRI', note: 'Warm wrap-up', dotColor: '#f5b841' },
  { dow: 6, name: 'Saturday', short: 'SAT', note: 'Creative space', dotColor: '#fb7185' },
];

export function getTimePeriod(date: Date = new Date()): TimePeriod {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

export function getAppearanceConfig(settings?: Partial<AppSettings>): AppearanceConfig {
  if (settings?.appearance) {
    const a = settings.appearance;
    return {
      themeId: a.themeId in APPEARANCE_THEMES ? a.themeId : DEFAULT_APPEARANCE_CONFIG.themeId,
      fontPackId: a.fontPackId in FONT_PACKS ? a.fontPackId : DEFAULT_APPEARANCE_CONFIG.fontPackId,
      glassIntensity: a.glassIntensity in GLASS_PRESETS ? a.glassIntensity : DEFAULT_APPEARANCE_CONFIG.glassIntensity,
      timeOfDayEnabled:
        typeof a.timeOfDayEnabled === 'boolean' ? a.timeOfDayEnabled : DEFAULT_APPEARANCE_CONFIG.timeOfDayEnabled,
      timeOfDayIntensity:
        a.timeOfDayIntensity in TIME_OF_DAY_INTENSITY_MULT
          ? a.timeOfDayIntensity
          : DEFAULT_APPEARANCE_CONFIG.timeOfDayIntensity,
      wallpaperEnabled: Boolean(a.wallpaperEnabled),
      wallpaperVisibility:
        a.wallpaperVisibility === 'subtle' ||
        a.wallpaperVisibility === 'balanced' ||
        a.wallpaperVisibility === 'visible'
          ? a.wallpaperVisibility
          : 'balanced',
    };
  }
  // Safe backward compatibility for v1.0.0 settings
  return {
    ...DEFAULT_APPEARANCE_CONFIG,
    timeOfDayEnabled: settings?.themeMode !== 'classic',
  };
}

export function isAppearanceEqual(a: AppearanceConfig, b: AppearanceConfig): boolean {
  return (
    a.themeId === b.themeId &&
    a.fontPackId === b.fontPackId &&
    a.glassIntensity === b.glassIntensity &&
    a.timeOfDayEnabled === b.timeOfDayEnabled &&
    a.timeOfDayIntensity === b.timeOfDayIntensity &&
    Boolean(a.wallpaperEnabled) === Boolean(b.wallpaperEnabled) &&
    (a.wallpaperVisibility ?? 'balanced') === (b.wallpaperVisibility ?? 'balanced')
  );
}

export interface ResolvedAppearance {
  config: AppearanceConfig;
  theme: AppearanceTheme;
  fontPack: FontPack;
  glass: GlassPreset;
  period: TimePeriod | 'off';
  periodProfile: TimeOfDayProfile | null;
  dayInfo: DayAccentNote;
  signature: string;
}

export function resolveAppearance(
  config: AppearanceConfig,
  date: Date = new Date(),
  previewPeriod?: TimePeriod | null
): ResolvedAppearance {
  const theme = APPEARANCE_THEMES[config.themeId] ?? APPEARANCE_THEMES.emerald;
  const fontPack = FONT_PACKS[config.fontPackId] ?? FONT_PACKS['neo-classic'];
  const glass = GLASS_PRESETS[config.glassIntensity] ?? GLASS_PRESETS.pure;
  const period = config.timeOfDayEnabled ? previewPeriod ?? getTimePeriod(date) : 'off';
  const periodProfile = period === 'off' ? null : TIME_OF_DAY_PROFILES[period];
  const dayInfo = DAY_ACCENTS[date.getDay()] ?? DAY_ACCENTS[1];
  const signature = `${theme.id}_${fontPack.id}_${glass.id}_${period}_${config.timeOfDayIntensity}_${dayInfo.dow}_${config.wallpaperEnabled ? config.wallpaperVisibility ?? 'balanced' : 'nowp'}`;

  return { config, theme, fontPack, glass, period, periodProfile, dayInfo, signature };
}

function clampAlpha(v: number, min = 0, max = 1): string {
  return Math.max(min, Math.min(max, v)).toFixed(3);
}

export function applyAppearanceToDocument(resolved: ResolvedAppearance): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const { theme, fontPack, glass, config, period, periodProfile, dayInfo } = resolved;

  root.dataset.themeId = theme.id;
  root.dataset.fontPack = fontPack.id;
  root.dataset.glass = glass.id;
  root.dataset.themePeriod = period;
  root.dataset.themeDay = String(dayInfo.dow);

  const todMult = TIME_OF_DAY_INTENSITY_MULT[config.timeOfDayIntensity] ?? 1.0;
  const overlayAlpha = periodProfile ? periodProfile.overlayAlpha * todMult : 0;
  const glowFactor = Math.max(
    0.2,
    glass.glowMultiplier * (1 + (periodProfile ? periodProfile.glowShift * todMult : 0))
  );
  const brightness = Math.max(
    0.84,
    Math.min(1.08, 1 + (periodProfile ? periodProfile.brightnessShift * todMult : 0))
  );

  // Subtle top-left / bottom-right glow opacity driven by Glass Intensity + Time-of-Day
  const glowTlAlpha = clampAlpha(0.34 * glowFactor, 0.08, 0.56);
  const glowBrAlpha = clampAlpha(0.17 * glowFactor, 0.04, 0.34);
  const glowCAlpha = clampAlpha(0.055 * glowFactor, 0.015, 0.14);

  const vars: Record<string, string> = {
    '--nap-bg-deep': theme.bgDeep,
    '--nap-bg-canvas': theme.bgCanvas,
    '--nap-bg-modal': theme.bgModal,
    '--nap-header-bg': `rgba(${theme.headerRgb}, ${glass.headerAlpha})`,

    '--nap-card-top': `rgba(${theme.cardTopRgb}, ${glass.cardTopAlpha})`,
    '--nap-card-bottom': `rgba(${theme.cardBottomRgb}, ${glass.cardBottomAlpha})`,
    '--nap-card-border': `rgba(${theme.cardBorderRgb}, ${glass.borderAlpha})`,
    '--nap-card-border-hover': `rgba(${theme.cardBorderRgb}, ${glass.borderHoverAlpha})`,

    '--nap-glass-blur': `${glass.blurPx}px`,
    '--nap-glass-specular': `rgba(255, 255, 255, ${glass.specularAlpha})`,
    '--nap-glass-shadow': `rgba(0, 0, 0, ${glass.shadowAlpha})`,

    '--nap-glow-tl': `rgba(${theme.glowTlRgb}, ${glowTlAlpha})`,
    '--nap-glow-br': `rgba(${theme.glowBrRgb}, ${glowBrAlpha})`,
    '--nap-glow-c': `rgba(${theme.glowCenterRgb}, ${glowCAlpha})`,

    '--nap-tod-overlay': periodProfile
      ? `rgba(${periodProfile.overlayColor}, ${clampAlpha(overlayAlpha, 0, 0.45)})`
      : 'rgba(0, 0, 0, 0)',
    '--nap-tod-brightness': brightness.toFixed(3),

    '--nap-hero-a': theme.heroA,
    '--nap-hero-b': theme.heroB,
    '--nap-hero-c': theme.heroC,
    '--nap-hero-d': theme.heroD,
    '--nap-hero-border': `rgba(${theme.heroBorderRgb}, ${clampAlpha(glass.borderHoverAlpha + 0.08, 0.18, 0.55)})`,

    '--nap-accent': theme.accent,
    '--nap-accent-bright': theme.accentBright,
    '--nap-accent-rgb': theme.accentRgb,
    '--nap-accent-soft': theme.accentSoft,
    '--nap-accent-ink': theme.accentInk,

    '--nap-text-main': theme.textMain,
    '--nap-text-secondary': theme.textSecondary,
    '--nap-text-muted': theme.textMuted,

    '--nap-hm-0': theme.heatmap[0],
    '--nap-hm-1': theme.heatmap[1],
    '--nap-hm-2': theme.heatmap[2],
    '--nap-hm-3': theme.heatmap[3],
    '--nap-hm-4': theme.heatmap[4],

    '--nap-node-fill': theme.nodeFill,
    '--nap-root-grad-a': theme.rootNodeGrad[0],
    '--nap-root-grad-b': theme.rootNodeGrad[1],
    '--nap-root-grad-c': theme.rootNodeGrad[2],
    '--nap-root-ink': theme.rootNodeInk,

    '--font-display': fontPack.fontDisplay,
    '--font-sans': fontPack.fontSans,
    '--nap-display-tracking': fontPack.displayTracking,
    '--nap-label-tracking': fontPack.labelTracking,
  };

  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty(k, v);
  }
}

// Legacy compatibility exports kept so existing unit tests or imports never break
export function resolveTheme(mode: ThemeMode, date: Date = new Date()) {
  const cfg: AppearanceConfig = {
    ...DEFAULT_APPEARANCE_CONFIG,
    timeOfDayEnabled: mode === 'auto',
  };
  const r = resolveAppearance(cfg, date);
  return {
    mode,
    period: r.period === 'off' ? 'classic' : r.period,
    dayAccent: { ...r.dayInfo, accent: r.theme.accent, accentBright: r.theme.accentBright },
    signature: mode === 'classic' ? 'classic' : `${r.period}_${r.dayInfo.dow}`,
  };
}
