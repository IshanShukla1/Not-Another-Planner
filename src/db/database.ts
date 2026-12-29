import Dexie, { type Table } from 'dexie';
import type {
  ActivityLog,
  AnnualGoal,
  AppSettings,
  CalendarEvent,
  CheckInLog,
  CustomSection,
  DailyLineLog,
  Habit,
  HabitCompletion,
  InsightItem,
  LifeWheelScore,
  MindMap,
  MindMapEdge,
  MindMapNode,
  MoveLog,
  NoteItem,
  QuickCaptureDraft,
  ReadingItem,
  ReadingLog,
  SectionPref,
  SleepLog,
  StreakLog,
  StreakTracker,
  TaskItem,
  WallpaperAsset,
  WaterLog,
} from '../types/models';

export class PlannerDatabase extends Dexie {
  settings!: Table<AppSettings, 'default'>;
  habits!: Table<Habit, string>;
  habitCompletions!: Table<HabitCompletion, string>;
  streakTrackers!: Table<StreakTracker, string>;
  streakLogs!: Table<StreakLog, string>;
  tasks!: Table<TaskItem, string>;
  calendarEvents!: Table<CalendarEvent, string>;
  waterLogs!: Table<WaterLog, string>;
  sleepLogs!: Table<SleepLog, string>;
  moveLogs!: Table<MoveLog, string>;
  readingLogs!: Table<ReadingLog, string>;
  checkIns!: Table<CheckInLog, string>;
  dailyLines!: Table<DailyLineLog, string>;
  annualGoals!: Table<AnnualGoal, string>;
  lifeWheelScores!: Table<LifeWheelScore, string>;
  mindMaps!: Table<MindMap, string>;
  mindMapNodes!: Table<MindMapNode, string>;
  mindMapEdges!: Table<MindMapEdge, string>;
  notes!: Table<NoteItem, string>;
  readingItems!: Table<ReadingItem, string>;
  quickCaptureDraft!: Table<QuickCaptureDraft, 'default'>;
  insightItems!: Table<InsightItem, string>;
  activityLogs!: Table<ActivityLog, string>;
  customSections!: Table<CustomSection, string>;
  sectionPrefs!: Table<SectionPref, string>;
  wallpapers!: Table<WallpaperAsset, string>;

  constructor() {
    super('not_another_planner_db');
    this.version(1).stores({
      settings: 'id',
      habits: 'id, archived, sortOrder',
      habitCompletions: 'id, habitId, date, [habitId+date]',
      streakTrackers: 'id, archived, sortOrder',
      streakLogs: 'id, trackerId, date, [trackerId+date]',
      tasks: 'id, bucket, date, completed, sortOrder',
      calendarEvents: 'id, date, category',
      waterLogs: 'date',
      sleepLogs: 'date',
      moveLogs: 'date',
      readingLogs: 'date',
      checkIns: 'date',
      dailyLines: 'date',
      annualGoals: 'id, year, category, completed, featured',
      lifeWheelScores: 'id, year, key, sortOrder',
      mindMaps: 'id, isHub, parentMapId',
      mindMapNodes: 'id, mapId, kind, targetMapId',
      mindMapEdges: 'id, mapId, source, target',
      notes: 'id, category, pinned, archived, updatedAt',
      quickCaptureDraft: 'id',
    });
    this.version(2).stores({
      settings: 'id',
      habits: 'id, archived, sortOrder',
      habitCompletions: 'id, habitId, date, [habitId+date]',
      streakTrackers: 'id, archived, sortOrder',
      streakLogs: 'id, trackerId, date, [trackerId+date]',
      tasks: 'id, bucket, date, completed, sortOrder',
      calendarEvents: 'id, date, category',
      waterLogs: 'date',
      sleepLogs: 'date',
      moveLogs: 'date',
      readingLogs: 'date',
      checkIns: 'date',
      dailyLines: 'date',
      annualGoals: 'id, year, category, completed, featured',
      lifeWheelScores: 'id, year, key, sortOrder',
      mindMaps: 'id, isHub, parentMapId',
      mindMapNodes: 'id, mapId, kind, targetMapId',
      mindMapEdges: 'id, mapId, source, target',
      notes: 'id, category, pinned, archived, updatedAt',
      readingItems: 'id, collection, status, updatedAt',
      quickCaptureDraft: 'id',
    });
    // v3 (v1.2.0 Project INSIGHTS): strictly additive migration — preserves every existing record
    this.version(3).stores({
      settings: 'id',
      habits: 'id, archived, sortOrder',
      habitCompletions: 'id, habitId, date, [habitId+date]',
      streakTrackers: 'id, archived, sortOrder',
      streakLogs: 'id, trackerId, date, [trackerId+date]',
      tasks: 'id, bucket, date, completed, sortOrder',
      calendarEvents: 'id, date, category',
      waterLogs: 'date',
      sleepLogs: 'date',
      moveLogs: 'date',
      readingLogs: 'date',
      checkIns: 'date',
      dailyLines: 'date',
      annualGoals: 'id, year, category, completed, featured',
      lifeWheelScores: 'id, year, key, sortOrder',
      mindMaps: 'id, isHub, parentMapId',
      mindMapNodes: 'id, mapId, kind, targetMapId',
      mindMapEdges: 'id, mapId, source, target',
      notes: 'id, category, sectionId, pinned, archived, updatedAt',
      readingItems: 'id, collection, status, updatedAt',
      quickCaptureDraft: 'id',
      insightItems: 'id, sectionId, kind, status, updatedAt',
      activityLogs: 'id, sectionId, itemId, trackerId, date, kind, createdAt',
      customSections: 'id, enabled, archived, sortOrder, updatedAt',
      sectionPrefs: 'id',
    });
    // v4 (v1.3.1 Project EXPRESSION): strictly additive local wallpaper blob store
    this.version(4).stores({
      settings: 'id',
      habits: 'id, archived, sortOrder',
      habitCompletions: 'id, habitId, date, [habitId+date]',
      streakTrackers: 'id, archived, sortOrder',
      streakLogs: 'id, trackerId, date, [trackerId+date]',
      tasks: 'id, bucket, date, completed, sortOrder',
      calendarEvents: 'id, date, category',
      waterLogs: 'date',
      sleepLogs: 'date',
      moveLogs: 'date',
      readingLogs: 'date',
      checkIns: 'date',
      dailyLines: 'date',
      annualGoals: 'id, year, category, completed, featured',
      lifeWheelScores: 'id, year, key, sortOrder',
      mindMaps: 'id, isHub, parentMapId',
      mindMapNodes: 'id, mapId, kind, targetMapId',
      mindMapEdges: 'id, mapId, source, target',
      notes: 'id, category, sectionId, pinned, archived, updatedAt',
      readingItems: 'id, collection, status, updatedAt',
      quickCaptureDraft: 'id',
      insightItems: 'id, sectionId, kind, status, updatedAt',
      activityLogs: 'id, sectionId, itemId, trackerId, date, kind, createdAt',
      customSections: 'id, enabled, archived, sortOrder, updatedAt',
      sectionPrefs: 'id',
      wallpapers: 'id',
    });
  }
}

export const db = new PlannerDatabase();

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}
