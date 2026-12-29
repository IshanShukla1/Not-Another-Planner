import { describe, expect, it } from 'vitest';
import { computeChildNodePosition } from '../mapsLayout';
import {
  MAX_WALLPAPER_FILE_BYTES,
  WALLPAPER_VISIBILITY_PRESETS,
  formatBytesCompact,
  validateWallpaperFileMeta,
} from '../wallpaper';
import { DEFAULT_APPEARANCE_CONFIG, isAppearanceEqual } from '../themeEngine';

describe('v1.3.1 maps child node layout', () => {
  it('places first child node outward from root without overlap', () => {
    const root = { id: 'root', x: 0, y: 0, kind: 'root' as const };
    const pos = computeChildNodePosition(root, [root]);
    expect(pos.x).toBe(255);
    expect(pos.y).toBe(0);
  });

  it('balances root children across right and left sides', () => {
    const root = { id: 'root', x: 0, y: 0, kind: 'root' as const };
    const rightChild = { id: 'c1', x: 255, y: 0, kind: 'branch' as const, parentId: 'root' };
    const nextPos = computeChildNodePosition(root, [root, rightChild]);
    expect(nextPos.x).toBe(-255);
  });

  it('steps vertically away from occupied siblings so branches never overlap', () => {
    const parent = { id: 'p1', x: 255, y: 0, kind: 'branch' as const };
    const existingSibling = { id: 'c1', x: 490, y: 0, kind: 'leaf' as const, parentId: 'p1' };
    const secondChild = computeChildNodePosition(parent, [parent, existingSibling]);
    expect(secondChild.x).toBe(490);
    expect(Math.abs(secondChild.y - existingSibling.y)).toBeGreaterThanOrEqual(94);
  });

  it('grows left-side nodes further left cleanly', () => {
    const leftParent = { id: 'p2', x: -255, y: 40, kind: 'branch' as const };
    const child = computeChildNodePosition(leftParent, [leftParent]);
    expect(child.x).toBe(-490);
    expect(child.y).toBe(40);
  });
});

describe('v1.3.1 wallpaper validation & dark-glass contrast presets', () => {
  it('accepts static JPG, PNG, and WebP files within size limit', () => {
    expect(validateWallpaperFileMeta({ type: 'image/jpeg', size: 1024, name: 'sky.jpg' }).ok).toBe(true);
    expect(validateWallpaperFileMeta({ type: 'image/png', size: 2048, name: 'desk.png' }).ok).toBe(true);
    expect(validateWallpaperFileMeta({ type: 'image/webp', size: 512, name: 'forest.webp' }).ok).toBe(true);
  });

  it('rejects SVG, GIF, empty, and oversized files', () => {
    expect(validateWallpaperFileMeta({ type: 'image/svg+xml', size: 500, name: 'vec.svg' }).ok).toBe(false);
    expect(validateWallpaperFileMeta({ type: 'image/gif', size: 500, name: 'anim.gif' }).ok).toBe(false);
    expect(validateWallpaperFileMeta({ type: 'application/pdf', size: 500, name: 'doc.pdf' }).ok).toBe(false);
    expect(validateWallpaperFileMeta({ type: 'image/png', size: 0, name: 'empty.png' }).ok).toBe(false);
    expect(
      validateWallpaperFileMeta({ type: 'image/jpeg', size: MAX_WALLPAPER_FILE_BYTES + 1, name: 'huge.jpg' }).ok
    ).toBe(false);
  });

  it('maintains ordered scrim & opacity hierarchy across visibility presets', () => {
    const { subtle, balanced, visible } = WALLPAPER_VISIBILITY_PRESETS;
    expect(subtle.imageOpacity).toBeLessThan(balanced.imageOpacity);
    expect(balanced.imageOpacity).toBeLessThan(visible.imageOpacity);
    expect(subtle.scrimAlpha).toBeGreaterThan(balanced.scrimAlpha);
    expect(balanced.scrimAlpha).toBeGreaterThan(visible.scrimAlpha);
    expect(formatBytesCompact(1536)).toBe('2 KB');
  });

  it('detects wallpaper preference changes in isAppearanceEqual', () => {
    const base = { ...DEFAULT_APPEARANCE_CONFIG, wallpaperEnabled: false, wallpaperVisibility: 'balanced' as const };
    expect(isAppearanceEqual(base, { ...base })).toBe(true);
    expect(isAppearanceEqual(base, { ...base, wallpaperEnabled: true })).toBe(false);
    expect(isAppearanceEqual(base, { ...base, wallpaperVisibility: 'visible' })).toBe(false);
  });
});
