export type TimePeriod = 'morning' | 'afternoon' | 'evening' | 'night';
export type ThemeMode = 'auto' | 'classic';

export interface TimePalette {
  id: TimePeriod;
  label: string;
  range: string;
  description: string;
  bgDeep: string;
  bgCanvas: string;
  cardTop: string;
  cardBottom: string;
  cardBorder: string;
  cardBorderHover: string;
  headerBg: string;
  glowTopLeft: string;
  glowBottomRight: string;
  glowCenter: string;
  heroA: string;
  heroB: string;
  heroC: string;
  heroD: string;
  heroBorder: string;
  textMain: string;
  textSecondary: string;
  textMuted: string;
}

export interface DayAccent {
  dow: number; // 0=Sun..6=Sat
  name: string;
  short: string;
  accent: string;
  accentBright: string;
  accentRgb: string;
  accentSoft: string;
  note: string;
}

export const CLASSIC_TIME_PALETTE: TimePalette = {
  id: 'afternoon',
  label: 'Original',
  range: 'Permanent',
  description: 'Signature deep forest emerald theme.',
  bgDeep: '#04100b',
  bgCanvas: '#05130e',
  cardTop: 'rgba(16, 40, 31, 0.92)',
  cardBottom: 'rgba(9, 25, 19, 0.96)',
  cardBorder: 'rgba(118, 196, 146, 0.16)',
  cardBorderHover: 'rgba(118, 216, 152, 0.28)',
  headerBg: 'rgba(5, 19, 14, 0.86)',
  glowTopLeft: 'rgba(72, 204, 118, 0.36)',
  glowBottomRight: 'rgba(62, 190, 108, 0.18)',
  glowCenter: 'rgba(85, 217, 138, 0.05)',
  heroA: 'rgba(96, 230, 136, 0.56)',
  heroB: 'rgba(44, 150, 84, 0.44)',
  heroC: 'rgba(16, 56, 36, 0.86)',
  heroD: 'rgba(10, 34, 23, 0.96)',
  heroBorder: 'rgba(145, 240, 169, 0.34)',
  textMain: '#f0f6ef',
  textSecondary: '#9bafa3',
  textMuted: '#657e70',
};

export const CLASSIC_DAY_ACCENT: DayAccent = {
  dow: -1,
  name: 'Classic Emerald',
  short: 'STD',
  accent: '#55d98a',
  accentBright: '#91f0a9',
  accentRgb: '85, 217, 138',
  accentSoft: '#d8f9e1',
  note: 'Original emerald highlight',
};

export const TIME_PALETTES: Record<TimePeriod, TimePalette> = {
  morning: {
    id: 'morning',
    label: 'Morning',
    range: '05:00 – 11:59',
    description: 'Warm sunlit amber dawn over deep olive espresso.',
    bgDeep: '#120f08',
    bgCanvas: '#18140b',
    cardTop: 'rgba(42, 34, 20, 0.90)',
    cardBottom: 'rgba(24, 20, 11, 0.96)',
    cardBorder: 'rgba(245, 196, 104, 0.18)',
    cardBorderHover: 'rgba(255, 214, 128, 0.34)',
    headerBg: 'rgba(22, 18, 10, 0.86)',
    glowTopLeft: 'rgba(245, 184, 65, 0.34)',
    glowBottomRight: 'rgba(232, 132, 72, 0.16)',
    glowCenter: 'rgba(250, 204, 102, 0.05)',
    heroA: 'rgba(248, 192, 78, 0.50)',
    heroB: 'rgba(196, 118, 42, 0.42)',
    heroC: 'rgba(72, 46, 18, 0.88)',
    heroD: 'rgba(34, 24, 12, 0.96)',
    heroBorder: 'rgba(255, 218, 138, 0.38)',
    textMain: '#faf5ea',
    textSecondary: '#c4b69c',
    textMuted: '#8a7d64',
  },
  afternoon: {
    id: 'afternoon',
    label: 'Afternoon',
    range: '12:00 – 16:59',
    description: 'Crisp signature forest emerald for clear daytime focus.',
    bgDeep: '#04110c',
    bgCanvas: '#061711',
    cardTop: 'rgba(16, 42, 32, 0.92)',
    cardBottom: 'rgba(9, 26, 20, 0.96)',
    cardBorder: 'rgba(116, 214, 152, 0.17)',
    cardBorderHover: 'rgba(130, 232, 168, 0.30)',
    headerBg: 'rgba(6, 23, 17, 0.86)',
    glowTopLeft: 'rgba(74, 216, 128, 0.35)',
    glowBottomRight: 'rgba(45, 190, 148, 0.17)',
    glowCenter: 'rgba(85, 217, 138, 0.05)',
    heroA: 'rgba(88, 226, 138, 0.54)',
    heroB: 'rgba(38, 148, 86, 0.44)',
    heroC: 'rgba(15, 56, 36, 0.86)',
    heroD: 'rgba(9, 34, 23, 0.96)',
    heroBorder: 'rgba(145, 240, 169, 0.35)',
    textMain: '#f0f7f1',
    textSecondary: '#9ab3a4',
    textMuted: '#658071',
  },
  evening: {
    id: 'evening',
    label: 'Evening',
    range: '17:00 – 20:59',
    description: 'Deep twilight plum & dusty rose sunset glow.',
    bgDeep: '#100b17',
    bgCanvas: '#150f1e',
    cardTop: 'rgba(36, 25, 48, 0.90)',
    cardBottom: 'rgba(20, 14, 29, 0.96)',
    cardBorder: 'rgba(210, 156, 245, 0.18)',
    cardBorderHover: 'rgba(232, 172, 248, 0.32)',
    headerBg: 'rgba(19, 14, 28, 0.86)',
    glowTopLeft: 'rgba(182, 108, 245, 0.32)',
    glowBottomRight: 'rgba(244, 114, 148, 0.18)',
    glowCenter: 'rgba(202, 126, 238, 0.05)',
    heroA: 'rgba(236, 122, 162, 0.48)',
    heroB: 'rgba(136, 72, 194, 0.44)',
    heroC: 'rgba(54, 28, 78, 0.90)',
    heroD: 'rgba(26, 16, 40, 0.97)',
    heroBorder: 'rgba(238, 172, 248, 0.34)',
    textMain: '#f5eff8',
    textSecondary: '#b8a8c7',
    textMuted: '#7f6d91',
  },
  night: {
    id: 'night',
    label: 'Night',
    range: '21:00 – 04:59',
    description: 'Calm midnight sapphire & cool starlight contrast.',
    bgDeep: '#050811',
    bgCanvas: '#070d1a',
    cardTop: 'rgba(15, 24, 44, 0.92)',
    cardBottom: 'rgba(9, 14, 27, 0.97)',
    cardBorder: 'rgba(112, 164, 248, 0.16)',
    cardBorderHover: 'rgba(138, 188, 255, 0.28)',
    headerBg: 'rgba(7, 12, 24, 0.90)',
    glowTopLeft: 'rgba(62, 134, 245, 0.28)',
    glowBottomRight: 'rgba(96, 108, 246, 0.16)',
    glowCenter: 'rgba(84, 152, 250, 0.04)',
    heroA: 'rgba(76, 158, 255, 0.44)',
    heroB: 'rgba(52, 82, 186, 0.42)',
    heroC: 'rgba(18, 34, 78, 0.92)',
    heroD: 'rgba(10, 18, 42, 0.98)',
    heroBorder: 'rgba(138, 192, 255, 0.30)',
    textMain: '#ebf1fb',
    textSecondary: '#98aac7',
    textMuted: '#5f7191',
  },
};

export const DAY_ACCENTS: DayAccent[] = [
  {
    dow: 0,
    name: 'Sunday',
    short: 'SUN',
    accent: '#86efac',
    accentBright: '#ccfadd',
    accentRgb: '134, 239, 172',
    accentSoft: '#e4fdef',
    note: 'Soft sage pearl',
  },
  {
    dow: 1,
    name: 'Monday',
    short: 'MON',
    accent: '#38d989',
    accentBright: '#8bf2bc',
    accentRgb: '56, 217, 137',
    accentSoft: '#d7fce8',
    note: 'Crisp emerald',
  },
  {
    dow: 2,
    name: 'Tuesday',
    short: 'TUE',
    accent: '#38bdf8',
    accentBright: '#93e1ff',
    accentRgb: '56, 189, 248',
    accentSoft: '#daf4ff',
    note: 'Sky cerulean',
  },
  {
    dow: 3,
    name: 'Wednesday',
    short: 'WED',
    accent: '#a78bfa',
    accentBright: '#d4c4ff',
    accentRgb: '167, 139, 250',
    accentSoft: '#ede7ff',
    note: 'Royal amethyst',
  },
  {
    dow: 4,
    name: 'Thursday',
    short: 'THU',
    accent: '#2dd4bf',
    accentBright: '#8df2e4',
    accentRgb: '45, 212, 191',
    accentSoft: '#d5fbf5',
    note: 'Aqua teal',
  },
  {
    dow: 5,
    name: 'Friday',
    short: 'FRI',
    accent: '#f5b841',
    accentBright: '#ffd98e',
    accentRgb: '245, 184, 65',
    accentSoft: '#fff0cf',
    note: 'Sunlit amber',
  },
  {
    dow: 6,
    name: 'Saturday',
    short: 'SAT',
    accent: '#fb7185',
    accentBright: '#ffb2bf',
    accentRgb: '251, 113, 133',
    accentSoft: '#ffe2e7',
    note: 'Warm coral rose',
  },
];

export interface ThemePreviewOverride {
  period?: TimePeriod;
  dow?: number;
}

export interface ResolvedTheme {
  mode: ThemeMode;
  period: TimePeriod | 'classic';
  palette: TimePalette;
  dayAccent: DayAccent;
  signature: string;
}

export function getTimePeriod(date: Date = new Date()): TimePeriod {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

export function resolveTheme(
  mode: ThemeMode,
  date: Date = new Date(),
  override?: ThemePreviewOverride | null
): ResolvedTheme {
  if (mode === 'classic' && !override?.period && override?.dow === undefined) {
    return {
      mode,
      period: 'classic',
      palette: CLASSIC_TIME_PALETTE,
      dayAccent: CLASSIC_DAY_ACCENT,
      signature: 'classic',
    };
  }
  const period = override?.period ?? getTimePeriod(date);
  const dow = override?.dow !== undefined ? override.dow : date.getDay();
  const palette = TIME_PALETTES[period];
  const dayAccent = DAY_ACCENTS[dow] ?? DAY_ACCENTS[1];
  return {
    mode: override?.period || override?.dow !== undefined ? 'auto' : mode,
    period,
    palette,
    dayAccent,
    signature: `${period}_${dow}`,
  };
}

export function applyThemeToDocument(theme: ResolvedTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const { palette, dayAccent } = theme;
  root.dataset.themePeriod = theme.period;
  root.dataset.themeDay = String(dayAccent.dow);

  const vars: Record<string, string> = {
    '--nap-bg-deep': palette.bgDeep,
    '--nap-bg-canvas': palette.bgCanvas,
    '--nap-card-top': palette.cardTop,
    '--nap-card-bottom': palette.cardBottom,
    '--nap-card-border': palette.cardBorder,
    '--nap-card-border-hover': palette.cardBorderHover,
    '--nap-header-bg': palette.headerBg,
    '--nap-glow-tl': palette.glowTopLeft,
    '--nap-glow-br': palette.glowBottomRight,
    '--nap-glow-c': palette.glowCenter,
    '--nap-hero-a': palette.heroA,
    '--nap-hero-b': palette.heroB,
    '--nap-hero-c': palette.heroC,
    '--nap-hero-d': palette.heroD,
    '--nap-hero-border': palette.heroBorder,
    '--nap-accent': dayAccent.accent,
    '--nap-accent-bright': dayAccent.accentBright,
    '--nap-accent-rgb': dayAccent.accentRgb,
    '--nap-accent-soft': dayAccent.accentSoft,
    '--nap-text-main': palette.textMain,
    '--nap-text-secondary': palette.textSecondary,
    '--nap-text-muted': palette.textMuted,
  };

  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty(k, v);
  }
}
