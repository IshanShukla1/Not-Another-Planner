import { z } from 'zod';
import { db } from '../db/database';

const backupSchema = z.object({
  app: z.literal('NOT ANOTHER PLANNER').optional(),
  version: z.number().int().min(1).default(1),
  exportedAt: z.string(),
  data: z.object({
    settings: z.array(z.record(z.string(), z.unknown())).optional(),
    habits: z.array(z.record(z.string(), z.unknown())).default([]),
    habitCompletions: z.array(z.record(z.string(), z.unknown())).default([]),
    streakTrackers: z.array(z.record(z.string(), z.unknown())).default([]),
    streakLogs: z.array(z.record(z.string(), z.unknown())).default([]),
    tasks: z.array(z.record(z.string(), z.unknown())).default([]),
    calendarEvents: z.array(z.record(z.string(), z.unknown())).default([]),
    waterLogs: z.array(z.record(z.string(), z.unknown())).default([]),
    sleepLogs: z.array(z.record(z.string(), z.unknown())).default([]),
    moveLogs: z.array(z.record(z.string(), z.unknown())).default([]),
    readingLogs: z.array(z.record(z.string(), z.unknown())).default([]),
    checkIns: z.array(z.record(z.string(), z.unknown())).default([]),
    dailyLines: z.array(z.record(z.string(), z.unknown())).default([]),
    annualGoals: z.array(z.record(z.string(), z.unknown())).default([]),
    lifeWheelScores: z.array(z.record(z.string(), z.unknown())).default([]),
    mindMaps: z.array(z.record(z.string(), z.unknown())).default([]),
    mindMapNodes: z.array(z.record(z.string(), z.unknown())).default([]),
    mindMapEdges: z.array(z.record(z.string(), z.unknown())).default([]),
    notes: z.array(z.record(z.string(), z.unknown())).default([]),
    readingItems: z.array(z.record(z.string(), z.unknown())).default([]),
    insightItems: z.array(z.record(z.string(), z.unknown())).default([]),
    activityLogs: z.array(z.record(z.string(), z.unknown())).default([]),
    customSections: z.array(z.record(z.string(), z.unknown())).default([]),
    sectionPrefs: z.array(z.record(z.string(), z.unknown())).default([]),
    quickCaptureDraft: z.array(z.record(z.string(), z.unknown())).optional(),
  }),
});

export type BackupPayload = z.infer<typeof backupSchema>;

export async function exportDatabaseToJson(): Promise<string> {
  const payload = {
    app: 'NOT ANOTHER PLANNER' as const,
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      settings: await db.settings.toArray(),
      habits: await db.habits.toArray(),
      habitCompletions: await db.habitCompletions.toArray(),
      streakTrackers: await db.streakTrackers.toArray(),
      streakLogs: await db.streakLogs.toArray(),
      tasks: await db.tasks.toArray(),
      calendarEvents: await db.calendarEvents.toArray(),
      waterLogs: await db.waterLogs.toArray(),
      sleepLogs: await db.sleepLogs.toArray(),
      moveLogs: await db.moveLogs.toArray(),
      readingLogs: await db.readingLogs.toArray(),
      checkIns: await db.checkIns.toArray(),
      dailyLines: await db.dailyLines.toArray(),
      annualGoals: await db.annualGoals.toArray(),
      lifeWheelScores: await db.lifeWheelScores.toArray(),
      mindMaps: await db.mindMaps.toArray(),
      mindMapNodes: await db.mindMapNodes.toArray(),
      mindMapEdges: await db.mindMapEdges.toArray(),
      notes: await db.notes.toArray(),
      readingItems: await db.readingItems.toArray(),
      insightItems: await db.insightItems.toArray(),
      activityLogs: await db.activityLogs.toArray(),
      customSections: await db.customSections.toArray(),
      sectionPrefs: await db.sectionPrefs.toArray(),
      quickCaptureDraft: await db.quickCaptureDraft.toArray(),
    },
  };
  return JSON.stringify(payload, null, 2);
}

export async function importDatabaseFromJson(rawJson: string): Promise<{ counts: Record<string, number> }> {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawJson);
  } catch {
    throw new Error('Invalid JSON file. Please select a valid backup export.');
  }

  const parsed = backupSchema.safeParse(parsedJson);
  if (!parsed.success) {
    throw new Error('Backup schema mismatch. Expected a NOT ANOTHER PLANNER export file.');
  }

  const d = parsed.data.data;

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
      ]);

      if (d.settings?.length) await db.settings.bulkPut(d.settings as never[]);
      if (d.habits.length) await db.habits.bulkPut(d.habits as never[]);
      if (d.habitCompletions.length) await db.habitCompletions.bulkPut(d.habitCompletions as never[]);
      if (d.streakTrackers.length) await db.streakTrackers.bulkPut(d.streakTrackers as never[]);
      if (d.streakLogs.length) await db.streakLogs.bulkPut(d.streakLogs as never[]);
      if (d.tasks.length) await db.tasks.bulkPut(d.tasks as never[]);
      if (d.calendarEvents.length) await db.calendarEvents.bulkPut(d.calendarEvents as never[]);
      if (d.waterLogs.length) await db.waterLogs.bulkPut(d.waterLogs as never[]);
      if (d.sleepLogs.length) await db.sleepLogs.bulkPut(d.sleepLogs as never[]);
      if (d.moveLogs.length) await db.moveLogs.bulkPut(d.moveLogs as never[]);
      if (d.readingLogs.length) await db.readingLogs.bulkPut(d.readingLogs as never[]);
      if (d.checkIns.length) await db.checkIns.bulkPut(d.checkIns as never[]);
      if (d.dailyLines.length) await db.dailyLines.bulkPut(d.dailyLines as never[]);
      if (d.annualGoals.length) await db.annualGoals.bulkPut(d.annualGoals as never[]);
      if (d.lifeWheelScores.length) await db.lifeWheelScores.bulkPut(d.lifeWheelScores as never[]);
      if (d.mindMaps.length) await db.mindMaps.bulkPut(d.mindMaps as never[]);
      if (d.mindMapNodes.length) await db.mindMapNodes.bulkPut(d.mindMapNodes as never[]);
      if (d.mindMapEdges.length) await db.mindMapEdges.bulkPut(d.mindMapEdges as never[]);
      if (d.notes.length) await db.notes.bulkPut(d.notes as never[]);
      if (d.readingItems.length) await db.readingItems.bulkPut(d.readingItems as never[]);
      if (d.insightItems.length) await db.insightItems.bulkPut(d.insightItems as never[]);
      if (d.activityLogs.length) await db.activityLogs.bulkPut(d.activityLogs as never[]);
      if (d.customSections.length) await db.customSections.bulkPut(d.customSections as never[]);
      if (d.sectionPrefs.length) await db.sectionPrefs.bulkPut(d.sectionPrefs as never[]);
      if (d.quickCaptureDraft?.length) await db.quickCaptureDraft.bulkPut(d.quickCaptureDraft as never[]);
    }
  );

  return {
    counts: {
      habits: d.habits.length,
      tasks: d.tasks.length,
      events: d.calendarEvents.length,
      goals: d.annualGoals.length,
      notes: d.notes.length,
      mindMaps: d.mindMaps.length,
      readingItems: d.readingItems.length,
      insightItems: d.insightItems.length,
      activityLogs: d.activityLogs.length,
      customSections: d.customSections.length,
    },
  };
}
