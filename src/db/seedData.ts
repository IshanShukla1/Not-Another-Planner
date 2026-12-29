import { db } from './database';
import { DEFAULT_APPEARANCE_CONFIG } from '../lib/themeEngine';
import type { AppSettings, LifeWheelScore } from '../types/models';

export const EVENT_CATEGORY_COLORS = {
  focus: '#3B6E4C',
  health: '#2F8A5B',
  personal: '#2B3A33',
  social: '#4B8258',
  routine: '#22332B',
  other: '#5E4B55',
} as const;

const WHEEL_CATEGORIES = [
  ['body', 'Body'],
  ['mind', 'Mind'],
  ['work', 'Work'],
  ['money', 'Money'],
  ['love', 'Love'],
  ['family', 'Family'],
  ['fun', 'Fun'],
  ['growth', 'Growth'],
] as const;

// Known demonstration record IDs from pre-release builds (removed safely once during upgrade)
const DEMO_HABIT_IDS = ['hab_move', 'hab_read', 'hab_phone', 'hab_plan'];
const DEMO_STREAK_IDS = ['str_scroll', 'str_sugar'];
const DEMO_TASK_IDS = [
  'tsk_top1', 'tsk_top2', 'tsk_top3',
  'tsk_plan1', 'tsk_plan2', 'tsk_plan3', 'tsk_plan4',
  'tsk_list1', 'tsk_list2', 'tsk_list3', 'tsk_list4',
  'tsk_hist_1', 'tsk_hist_2', 'tsk_hist_3', 'tsk_hist_4', 'tsk_hist_5',
];
const DEMO_EVENT_IDS = [
  'evt_morning_pages', 'evt_gym', 'evt_deep_mon', 'evt_deep_tue', 'evt_deep_wed',
  'evt_team_call', 'evt_lunch_sam', 'evt_dry_clean', 'evt_deep_thu', 'evt_dinner_friends',
  'evt_deep_fri', 'evt_pickle', 'evt_dentist', 'evt_call_mom', 'evt_sunday_reset', 'evt_walk',
];
const DEMO_GOAL_IDS = ['goal_marathon', 'goal_business', 'goal_invest', 'goal_travel'];
const DEMO_MAP_IDS = ['map_hub', 'map_gym', 'map_business', 'map_travel', 'map_marriage', 'map_finance'];
const DEMO_NOTE_IDS = ['note_1', 'note_2', 'note_3', 'note_4', 'note_5'];

export function createCleanSettings(nowIso: string = new Date().toISOString()): AppSettings {
  return {
    id: 'default',
    userName: '',
    userBio: '',
    wordOfTheYear: '',
    activeYear: 2027,
    weekStart: 1,
    timeFormat: '12h',
    dateFormat: 'MMM d, yyyy',
    waterTarget: 0, // Configurable by user
    waterServingMl: 250,
    sleepTarget: 7.5,
    sleepPreferredBedtime: '23:30',
    sleepPreferredWake: '07:30',
    moveTargetMinutes: 30,
    exerciseWeeklyTarget: 4,
    readingTargetPages: 20,
    readingTargetMinutes: 15,
    currentBookTitle: '',
    ambientGlow: true,
    compactDensity: false,
    themeMode: 'auto',
    appearance: { ...DEFAULT_APPEARANCE_CONFIG },
    onboardingCompleted: false,
    demoCleanupDone: true,
    blueprint2027Initialized: false,
    initializedAt: nowIso,
    updatedAt: nowIso,
  };
}

export function buildEmptyWheel(year: number, nowIso: string = new Date().toISOString()): LifeWheelScore[] {
  return WHEEL_CATEGORIES.map(([key, label], idx) => ({
    id: `${year}_${key}`,
    year,
    key,
    label,
    score: 0, // 0 = unrated until user actively scores it
    sortOrder: idx,
    updatedAt: nowIso,
  }));
}

let initPromise: Promise<void> | null = null;

/**
 * Ensures database is initialized cleanly with ZERO demo/sample data.
 * If an older pre-v1.0 database exists with seeded demonstration records,
 * performs a safe one-time cleanup removing only known demo records while
 * preserving any genuine user-created items.
 */
export async function ensureSeeded(): Promise<void> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const existing = await db.settings.get('default');
    const nowIso = new Date().toISOString();

    if (!existing) {
      await db.settings.put(createCleanSettings(nowIso));
      await db.quickCaptureDraft.put({ id: 'default', text: '', updatedAt: nowIso });
      await db.lifeWheelScores.bulkPut(buildEmptyWheel(2027, nowIso));
      return;
    }

    // Backfill newly introduced v1.0 settings properties safely
    const patch: Partial<AppSettings> = {};
    if (!existing.themeMode) patch.themeMode = 'auto';
    if (existing.onboardingCompleted === undefined) patch.onboardingCompleted = false;

    // One-time safe cleanup of preloaded demo records from earlier builds
    if (!existing.demoCleanupDone) {
      await db.transaction(
        'rw',
        [
          db.settings,
          db.habits,
          db.habitCompletions,
          db.streakTrackers,
          db.streakLogs,
          db.tasks,
          db.calendarEvents,
          db.waterLogs,
          db.sleepLogs,
          db.moveLogs,
          db.readingLogs,
          db.checkIns,
          db.dailyLines,
          db.annualGoals,
          db.lifeWheelScores,
          db.mindMaps,
          db.mindMapNodes,
          db.mindMapEdges,
          db.notes,
          db.quickCaptureDraft,
        ],
        async () => {
          // Only strip known demo IDs (leaves user-created IDs intact)
          await db.habits.bulkDelete(DEMO_HABIT_IDS);
          for (const hid of DEMO_HABIT_IDS) {
            await db.habitCompletions.where('habitId').equals(hid).delete();
          }
          await db.streakTrackers.bulkDelete(DEMO_STREAK_IDS);
          for (const sid of DEMO_STREAK_IDS) {
            await db.streakLogs.where('trackerId').equals(sid).delete();
          }
          await db.tasks.bulkDelete(DEMO_TASK_IDS);
          await db.calendarEvents.bulkDelete(DEMO_EVENT_IDS);
          await db.annualGoals.bulkDelete(DEMO_GOAL_IDS);
          await db.notes.bulkDelete(DEMO_NOTE_IDS);

          // Remove demo mind maps & associated nodes/edges only if they carry demo IDs
          await db.mindMaps.bulkDelete(DEMO_MAP_IDS);
          for (const mid of DEMO_MAP_IDS) {
            await db.mindMapNodes.where('mapId').equals(mid).delete();
            await db.mindMapEdges.where('mapId').equals(mid).delete();
          }

          // Clear demo-only quick capture draft if unchanged
          const draft = await db.quickCaptureDraft.get('default');
          if (draft?.text === 'dentist tue 4pm\ngym every mon wed fri 7am\nbuy flowers') {
            await db.quickCaptureDraft.put({ id: 'default', text: '', updatedAt: nowIso });
          }

          // Clear seeded demo life-wheel scores if exact original demo values exist
          const wheel = await db.lifeWheelScores.where('year').equals(2027).toArray();
          const demoSignature = 'body:6,family:7,fun:4,growth:6,love:8,mind:5,money:6,work:8';
          const currentSignature = wheel
            .map((w) => `${w.key}:${w.score}`)
            .sort()
            .join(',');
          if (currentSignature === demoSignature) {
            await db.lifeWheelScores.bulkPut(buildEmptyWheel(2027, nowIso));
          }

          // Clear demo daily lines if exact demo strings
          const lines = await db.dailyLines.toArray();
          for (const line of lines) {
            if (
              line.text === 'Good day. Got the hard thing done before lunch.' ||
              line.text === 'Kept it steady, still moved. That counts.'
            ) {
              await db.dailyLines.delete(line.date);
            }
          }

          // If DB now has no habits & no tasks, also clear the pre-seeded historical log arrays
          const remainingHabits = await db.habits.count();
          const remainingTasks = await db.tasks.count();
          if (remainingHabits === 0 && remainingTasks === 0) {
            await Promise.all([
              db.waterLogs.clear(),
              db.sleepLogs.clear(),
              db.moveLogs.clear(),
              db.readingLogs.clear(),
              db.checkIns.clear(),
            ]);
          }

          patch.demoCleanupDone = true;
          if (existing.userName === 'Alex' && remainingHabits === 0 && remainingTasks === 0) {
            patch.userName = '';
            patch.userBio = '';
            patch.wordOfTheYear = '';
            patch.currentBookTitle = '';
          }
          patch.updatedAt = nowIso;
          await db.settings.update('default', patch);
        }
      );
    } else if (Object.keys(patch).length > 0) {
      patch.updatedAt = nowIso;
      await db.settings.update('default', patch);
    }
  })();
  return initPromise;
}

export async function clearAllUserData(): Promise<void> {
  const nowIso = new Date().toISOString();
  await db.transaction(
    'rw',
    [
      db.settings,
      db.habits,
      db.habitCompletions,
      db.streakTrackers,
      db.streakLogs,
      db.tasks,
      db.calendarEvents,
      db.waterLogs,
      db.sleepLogs,
      db.moveLogs,
      db.readingLogs,
      db.checkIns,
      db.dailyLines,
      db.annualGoals,
      db.lifeWheelScores,
      db.mindMaps,
      db.mindMapNodes,
      db.mindMapEdges,
      db.notes,
      db.readingItems,
      db.insightItems,
      db.activityLogs,
      db.customSections,
      db.sectionPrefs,
      db.quickCaptureDraft,
    ],
    async () => {
      await Promise.all([
        db.habits.clear(),
        db.habitCompletions.clear(),
        db.streakTrackers.clear(),
        db.streakLogs.clear(),
        db.tasks.clear(),
        db.calendarEvents.clear(),
        db.waterLogs.clear(),
        db.sleepLogs.clear(),
        db.moveLogs.clear(),
        db.readingLogs.clear(),
        db.checkIns.clear(),
        db.dailyLines.clear(),
        db.annualGoals.clear(),
        db.lifeWheelScores.clear(),
        db.mindMaps.clear(),
        db.mindMapNodes.clear(),
        db.mindMapEdges.clear(),
        db.notes.clear(),
        db.readingItems.clear(),
        db.insightItems.clear(),
        db.activityLogs.clear(),
        db.customSections.clear(),
        db.sectionPrefs.clear(),
        db.quickCaptureDraft.clear(),
      ]);

      const current = await db.settings.get('default');
      await db.settings.put({
        ...createCleanSettings(nowIso),
        themeMode: current?.themeMode ?? 'auto',
        ambientGlow: current?.ambientGlow ?? true,
        onboardingCompleted: current?.onboardingCompleted ?? true,
        blueprint2027Initialized: true,
      });
      await db.quickCaptureDraft.put({ id: 'default', text: '', updatedAt: nowIso });
      await db.lifeWheelScores.bulkPut(buildEmptyWheel(2027, nowIso));
    }
  );
}
