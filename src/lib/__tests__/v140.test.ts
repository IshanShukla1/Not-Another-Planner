import { describe, expect, it } from 'vitest';
import {
  getAppRuntime,
  getRuntimeLabel,
  isCompactViewport,
  isTauriDesktop,
} from '../platform';

describe('v1.4.0 platform abstraction helpers', () => {
  it('detects web runtime safely in jsdom without Tauri or Capacitor globals', () => {
    expect(isTauriDesktop()).toBe(false);
    expect(getAppRuntime()).toBe('web');
    expect(getRuntimeLabel('web')).toBe('Local Browser Workspace');
    expect(getRuntimeLabel('tauri-desktop')).toBe('Windows Desktop (Tauri 2)');
    expect(getRuntimeLabel('capacitor-android')).toBe('Android App (Capacitor)');
  });

  it('classifies mobile vs tablet/desktop widths at the 768px boundary', () => {
    expect(isCompactViewport(320)).toBe(true);
    expect(isCompactViewport(390)).toBe(true);
    expect(isCompactViewport(430)).toBe(true);
    expect(isCompactViewport(767)).toBe(true);
    expect(isCompactViewport(768)).toBe(false);
    expect(isCompactViewport(1024)).toBe(false);
    expect(isCompactViewport(1440)).toBe(false);
  });
});
