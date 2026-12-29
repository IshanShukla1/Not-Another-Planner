/**
 * Original, handcrafted editorial SVG illustrations for NOT ANOTHER PLANNER v1.3.0.
 * 100% theme-aware using semantic `--nap-*` CSS tokens so every artwork harmonizes
 * across all 7 dark palettes and glass presets without hardcoded emerald hues.
 */

interface ArtProps {
  className?: string;
}

export function ArtReadingRoom({ className = 'w-28 h-20' }: ArtProps) {
  return (
    <svg viewBox="0 0 120 84" fill="none" className={className} aria-hidden="true">
      <circle cx="60" cy="40" r="30" stroke="var(--nap-accent)" strokeOpacity="0.18" strokeDasharray="3 4" />
      <path d="M22 58C35 52 48 53 60 60C72 53 85 52 98 58V28C85 22 72 23 60 30C48 23 35 22 22 28V58Z" fill="rgba(var(--nap-accent-rgb), 0.10)" stroke="var(--nap-accent-bright)" strokeOpacity="0.65" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M60 30V60" stroke="var(--nap-accent-bright)" strokeOpacity="0.7" strokeWidth="1.2" />
      <path d="M31 36C38 33 46 33 52 36M31 44C38 41 46 41 52 44" stroke="var(--nap-text-secondary)" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M68 36C74 33 82 33 89 36M68 44C74 41 82 41 89 44" stroke="var(--nap-text-secondary)" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="60" cy="14" r="2.2" fill="var(--nap-accent-soft)" />
      <path d="M44 17C50 13 70 13 76 17" stroke="var(--nap-accent-bright)" strokeOpacity="0.45" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

export function ArtAcademics({ className = 'w-28 h-20' }: ArtProps) {
  return (
    <svg viewBox="0 0 120 84" fill="none" className={className} aria-hidden="true">
      <rect x="28" y="18" width="64" height="50" rx="8" fill="rgba(var(--nap-accent-rgb), 0.08)" stroke="var(--nap-accent-bright)" strokeOpacity="0.55" strokeWidth="1.4" />
      <path d="M40 31H78M40 41H70M40 51H62" stroke="var(--nap-text-secondary)" strokeOpacity="0.5" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M74 12L86 24" stroke="var(--nap-accent-soft)" strokeOpacity="0.8" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="88" cy="56" r="10" fill="var(--nap-bg-modal)" stroke="var(--nap-accent-bright)" strokeOpacity="0.7" strokeWidth="1.4" />
      <path d="M88 51V56L91.5 58" stroke="var(--nap-accent-soft)" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export function ArtWork({ className = 'w-28 h-20' }: ArtProps) {
  return (
    <svg viewBox="0 0 120 84" fill="none" className={className} aria-hidden="true">
      <rect x="22" y="28" width="44" height="36" rx="7" fill="rgba(var(--nap-accent-rgb), 0.08)" stroke="var(--nap-text-secondary)" strokeOpacity="0.45" strokeWidth="1.3" />
      <rect x="44" y="18" width="54" height="40" rx="8" fill="var(--nap-bg-modal)" fillOpacity="0.8" stroke="var(--nap-accent-bright)" strokeOpacity="0.65" strokeWidth="1.4" />
      <path d="M54 31H88M54 40H78M54 48H68" stroke="var(--nap-accent-soft)" strokeOpacity="0.65" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="94" cy="22" r="3" fill="var(--nap-accent-bright)" />
    </svg>
  );
}

export function ArtWellbeing({ className = 'w-28 h-20' }: ArtProps) {
  return (
    <svg viewBox="0 0 120 84" fill="none" className={className} aria-hidden="true">
      <circle cx="60" cy="42" r="28" stroke="var(--nap-accent)" strokeOpacity="0.18" strokeWidth="1.2" />
      <circle cx="60" cy="42" r="18" stroke="var(--nap-accent-bright)" strokeOpacity="0.32" strokeDasharray="3 3" />
      <path d="M18 46C30 46 34 28 45 28C54 28 57 54 67 54C77 54 81 36 90 36C95 36 98 46 102 46" stroke="var(--nap-accent-bright)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="67" cy="54" r="3" fill="var(--nap-accent-soft)" />
    </svg>
  );
}

export function ArtLearning({ className = 'w-28 h-20' }: ArtProps) {
  return (
    <svg viewBox="0 0 120 84" fill="none" className={className} aria-hidden="true">
      <circle cx="60" cy="42" r="26" stroke="var(--nap-accent-bright)" strokeOpacity="0.25" strokeWidth="1.2" />
      <path d="M60 12L66 36L90 42L66 48L60 72L54 48L30 42L54 36L60 12Z" fill="rgba(var(--nap-accent-rgb), 0.14)" stroke="var(--nap-accent-bright)" strokeOpacity="0.7" strokeWidth="1.3" strokeLinejoin="round" />
      <circle cx="60" cy="42" r="3.5" fill="var(--nap-accent-soft)" />
    </svg>
  );
}

export function ArtNotes({ className = 'w-28 h-20' }: ArtProps) {
  return (
    <svg viewBox="0 0 120 84" fill="none" className={className} aria-hidden="true">
      <path d="M36 16H74L88 30V68H36V16Z" fill="rgba(var(--nap-accent-rgb), 0.08)" stroke="var(--nap-accent-bright)" strokeOpacity="0.6" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M74 16V30H88" stroke="var(--nap-accent-bright)" strokeOpacity="0.6" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M46 38H76M46 47H72M46 56H62" stroke="var(--nap-text-secondary)" strokeOpacity="0.55" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="26" cy="24" r="2" fill="var(--nap-accent-soft)" fillOpacity="0.7" />
    </svg>
  );
}

export function ArtMindMap({ className = 'w-32 h-24' }: ArtProps) {
  return (
    <svg viewBox="0 0 140 96" fill="none" className={className} aria-hidden="true">
      <circle cx="70" cy="48" r="36" stroke="var(--nap-accent)" strokeOpacity="0.16" strokeDasharray="3 4" />
      <path d="M70 48L32 28M70 48L108 26M70 48L36 72M70 48L104 70" stroke="var(--nap-accent-bright)" strokeOpacity="0.48" strokeWidth="1.3" strokeDasharray="3 3" />
      <circle cx="70" cy="48" r="14" fill="rgba(var(--nap-accent-rgb), 0.2)" stroke="var(--nap-accent-bright)" strokeWidth="1.6" />
      <circle cx="32" cy="28" r="7" fill="var(--nap-bg-modal)" stroke="var(--nap-accent-bright)" strokeOpacity="0.75" strokeWidth="1.4" />
      <circle cx="108" cy="26" r="7" fill="var(--nap-bg-modal)" stroke="var(--nap-text-secondary)" strokeOpacity="0.7" strokeWidth="1.4" />
      <circle cx="36" cy="72" r="6" fill="var(--nap-bg-modal)" stroke="var(--nap-accent-soft)" strokeOpacity="0.7" strokeWidth="1.3" />
      <circle cx="104" cy="70" r="6" fill="var(--nap-bg-modal)" stroke="var(--nap-accent-bright)" strokeOpacity="0.65" strokeWidth="1.3" />
      <circle cx="70" cy="48" r="3.5" fill="var(--nap-accent-soft)" />
    </svg>
  );
}

export function ArtCalmHorizon({ className = 'w-24 h-16' }: ArtProps) {
  return (
    <svg viewBox="0 0 100 64" fill="none" className={className} aria-hidden="true">
      <path d="M12 46H88" stroke="var(--nap-accent-bright)" strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M26 46C26 32.7 36.7 22 50 22C63.3 22 74 32.7 74 46" fill="rgba(var(--nap-accent-rgb), 0.12)" stroke="var(--nap-accent-bright)" strokeOpacity="0.65" strokeWidth="1.4" />
      <circle cx="50" cy="14" r="2" fill="var(--nap-accent-soft)" />
      <path d="M30 53H70" stroke="var(--nap-text-secondary)" strokeOpacity="0.32" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
