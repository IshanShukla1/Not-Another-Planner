import { describe, expect, it } from 'vitest';
import { filterLegacyMirroredTasks } from '../analytics';
import { resolveSectionLabel } from '../insightsAnalytics';
import type { TaskItem } from '../../types/models';

const baseTask = (overrides: Partial<TaskItem>): TaskItem => ({
  id: 't1',
  title: 'Team Sync',
  bucket: 'plan',
  completed: false,
  priority: 'medium',
  category: 'Scheduled',
  date: '2026-12-29',
  time: '10:00',
  durationMinutes: 30,
  sortOrder: 0,
  createdAt: '2026-12-29T00:00:00.000Z',
  ...overrides,
});

describe('v1.3.0 polish helpers', () => {
  it('hides legacy mirrored Scheduled tasks when a matching calendar event exists (UX-01)', () => {
    const tasks: TaskItem[] = [
      baseTask({ id: 'mirrored', title: 'Team Sync', category: 'Scheduled', time: '10:00' }),
      baseTask({ id: 'case_insensitive', title: '  team sync  ', category: 'Scheduled', time: '10:00' }),
      baseTask({ id: 'untimed_same_title', title: 'Team Sync', category: 'Scheduled', time: undefined }),
      baseTask({ id: 'different_category', title: 'Team Sync', category: 'Work', time: '14:00' }),
      baseTask({ id: 'unique_task', title: 'Finish physics sheet', category: 'Study', time: '16:00' }),
    ];

    const result = filterLegacyMirroredTasks(tasks, [{ title: 'Team Sync' }]);
    expect(result.map((t) => t.id)).toEqual([
      'untimed_same_title',
      'different_category',
      'unique_task',
    ]);
  });

  it('preserves all tasks when there are no calendar events', () => {
    const tasks = [baseTask({ id: 'a', title: 'Morning walk', category: 'Scheduled', time: '07:00' })];
    expect(filterLegacyMirroredTasks(tasks, [])).toHaveLength(1);
  });

  it('resolves built-in and custom section IDs to human-readable labels without leaking raw csec_* IDs (UX-15)', () => {
    const customSections = [
      { id: 'csec_guitar_123', name: 'Guitar Practice' },
      { id: 'csec_photo_456', name: 'Astrophotography' },
    ];

    expect(resolveSectionLabel('academics', customSections)).toBe('Academics');
    expect(resolveSectionLabel('reading', customSections)).toBe('Reading Room');
    expect(resolveSectionLabel('csec_guitar_123', customSections)).toBe('Guitar Practice');
    expect(resolveSectionLabel('csec_deleted_999', customSections)).toBe('Custom Section');
    expect(resolveSectionLabel(undefined, customSections)).toBeNull();
  });
});
