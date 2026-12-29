/**
 * Thin platform-capability boundary separating desktop (Tauri 2) and future
 * mobile (Capacitor Android, v1.5.0) details from UI components.
 */

export type AppRuntime = 'tauri-desktop' | 'capacitor-android' | 'capacitor-ios' | 'web';

export function isTauriDesktop(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

export function getAppRuntime(): AppRuntime {
  if (isTauriDesktop()) return 'tauri-desktop';
  if (isCapacitorNative()) {
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    return /android/i.test(ua) ? 'capacitor-android' : 'capacitor-ios';
  }
  return 'web';
}

export function getRuntimeLabel(runtime: AppRuntime = getAppRuntime()): string {
  switch (runtime) {
    case 'tauri-desktop':
      return 'Windows Desktop (Tauri 2)';
    case 'capacitor-android':
      return 'Android App (Capacitor)';
    case 'capacitor-ios':
      return 'iOS App (Capacitor)';
    default:
      return 'Local Browser Workspace';
  }
}

export function isCompactViewport(width?: number): boolean {
  if (typeof width === 'number') return width < 768;
  return typeof window !== 'undefined' && window.innerWidth < 768;
}
