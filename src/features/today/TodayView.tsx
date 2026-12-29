import { useLiveQuery } from 'dexie-react-hooks';
import { motion } from 'motion/react';
import { db } from '../../db/database';
import { NAP_CARD_ITEM, NAP_STAGGER_CONTAINER } from '../../lib/motionPresets';
import {
  computeTodayCompletionPct,
  getSevenNightSleepAvg,
  getWeeklyHabitCount,
  isEventOnDate,
  isRecurringTaskOnDate,
} from '../../lib/analytics';
import { getTodayKey, getWeekDates } from '../../lib/dates';
import type { AppSettings, BuiltInSectionId, InsightsSubTab, NavTab } from '../../types/models';
import { HeroDateCard } from './HeroDateCard';
import { ClearYourHeadCard } from './ClearYourHeadCard';
import { TopThreeCard } from './TopThreeCard';
import { TodaysPlanCard } from './TodaysPlanCard';
import { WaterCard } from './WaterCard';
import { SleepCard } from './SleepCard';
import { MoveCard } from './MoveCard';
import { HabitsCard } from './HabitsCard';
import { ReadingCard } from './ReadingCard';
import { CheckInCard } from './CheckInCard';
import { TheListCard } from './TheListCard';
import { StreaksCard } from './StreaksCard';
import { OneLineADayCard } from './OneLineADayCard';
import { WordOfYearCard } from './WordOfYearCard';

interface TodayViewProps {
  settings: AppSettings;
  onNavigate: (tab: NavTab) => void;
  onOpenInsights?: (subTab?: InsightsSubTab, builtInId?: BuiltInSectionId) => void;
}

export function TodayView({ settings, onNavigate, onOpenInsights }: TodayViewProps) {
  const todayKey = getTodayKey();
  const weekKeys = getWeekDates(todayKey, settings.weekStart);

  const data = useLiveQuery(async () => {
    const [
      habits,
      habitCompletions,
      tasks,
      waterLogs,
      sleepLogs,
      moveLogs,
      readingLogs,
      checkIns,
      streakTrackers,
      streakLogs,
      dailyLines,
      goals,
      events,
      readingItems,
      draft,
    ] = await Promise.all([
      db.habits.toArray(),
      db.habitCompletions.toArray(),
      db.tasks.toArray(),
      db.waterLogs.toArray(),
      db.sleepLogs.toArray(),
      db.moveLogs.toArray(),
      db.readingLogs.toArray(),
      db.checkIns.toArray(),
      db.streakTrackers.toArray(),
      db.streakLogs.toArray(),
      db.dailyLines.toArray(),
      db.annualGoals.where('year').equals(settings.activeYear).toArray(),
      db.calendarEvents.toArray(),
      db.readingItems.toArray(),
      db.quickCaptureDraft.get('default'),
    ]);
    return {
      habits,
      habitCompletions,
      tasks,
      waterLogs,
      sleepLogs,
      moveLogs,
      readingLogs,
      checkIns,
      streakTrackers,
      streakLogs,
      dailyLines,
      goals,
      events,
      readingItems,
      draftText: draft?.text ?? '',
    };
  }, [settings.activeYear, todayKey]);

  if (!data) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 animate-pulse">
        <div className="lg:col-span-5 h-44 nap-card" />
        <div className="lg:col-span-4 h-44 nap-card" />
        <div className="lg:col-span-3 h-44 nap-card" />
        <div className="lg:col-span-4 h-96 nap-card" />
        <div className="lg:col-span-8 h-96 nap-card" />
      </div>
    );
  }

  const todayWater = data.waterLogs.find((w) => w.date === todayKey);
  const todaySleep = data.sleepLogs.find((s) => s.date === todayKey);
  const todayMove = data.moveLogs.find((m) => m.date === todayKey);
  const todayReading = data.readingLogs.find((r) => r.date === todayKey);
  const todayCheckIn = data.checkIns.find((c) => c.date === todayKey);

  const top3Tasks = data.tasks
    .filter((t) => t.bucket === 'top3' && (t.date === todayKey || !t.date))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const planTasks = data.tasks.filter(
    (t) =>
      (t.bucket === 'plan' && isRecurringTaskOnDate(t, todayKey))
  );
  const todayEvents = data.events.filter((ev) => isEventOnDate(ev, todayKey));
  const activeReadingBooks = data.readingItems.filter(
    (i) => i.collection === 'books' && i.status === 'reading'
  );
  const upcomingBoardTasks = data.tasks.filter(
    (t) =>
      t.bucket === 'plan' &&
      t.recurrencePattern &&
      t.recurrencePattern !== 'once' &&
      t.recurrenceAnchorDate &&
      todayKey < t.recurrenceAnchorDate
  );
  const listTasks = data.tasks.filter((t) => t.bucket === 'list');
  const nextTask = planTasks
    .filter((t) => !t.completed)
    .sort((a, b) => (a.time ?? '23:59').localeCompare(b.time ?? '23:59'))[0];

  const completion = computeTodayCompletionPct({
    dateKey: todayKey,
    habits: data.habits,
    habitCompletions: data.habitCompletions,
    tasks: data.tasks,
    waterLog: todayWater,
    waterTarget: settings.waterTarget,
    sleepLog: todaySleep,
    moveLog: todayMove,
    moveTarget: settings.moveTargetMinutes,
    readingLog: todayReading,
    readingTarget: settings.readingTargetPages,
    checkInLog: todayCheckIn,
  });

  const sleepStats = getSevenNightSleepAvg(data.sleepLogs, todayKey);
  const weekSet = new Set(weekKeys);
  const pagesThisWeek = data.readingLogs
    .filter((r) => weekSet.has(r.date))
    .reduce((acc, r) => acc + r.pages, 0);

  const exerciseHabit = data.habits.find(
    (h) => h.isExerciseTracker || h.id === 'hab_2027_exercise' || h.weeklyTarget
  );
  const weeklyExerciseSessions = exerciseHabit
    ? getWeeklyHabitCount(exerciseHabit.id, data.habitCompletions, weekKeys)
    : undefined;

  const featuredGoal = data.goals.find((g) => g.featured) ?? data.goals[0];

  return (
    <motion.div
      variants={NAP_STAGGER_CONTAINER}
      initial="hidden"
      animate="show"
      className="space-y-3"
    >
      {/* Row 1: Hero Date Card | Clear Your Head | Top 3 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3">
        <motion.div variants={NAP_CARD_ITEM} className="lg:col-span-5">
          <HeroDateCard
            dateKey={todayKey}
            activeYear={settings.activeYear}
            completionPct={completion.pct}
            completedUnits={completion.completedUnits}
            totalUnits={completion.totalUnits}
            nextTask={nextTask}
            timeFormat={settings.timeFormat}
          />
        </motion.div>
        <motion.div variants={NAP_CARD_ITEM} className="lg:col-span-4">
          <ClearYourHeadCard initialText={data.draftText} todayKey={todayKey} />
        </motion.div>
        <motion.div variants={NAP_CARD_ITEM} className="md:col-span-2 lg:col-span-3">
          <TopThreeCard items={top3Tasks} todayKey={todayKey} />
        </motion.div>
      </div>

      {/* Row 2+3: Left tall Today's Plan | Right 2 stacked rows */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        <motion.div variants={NAP_CARD_ITEM} className="lg:col-span-4">
          <TodaysPlanCard
            tasks={planTasks}
            todayEvents={todayEvents}
            upcomingBoardTasks={upcomingBoardTasks}
            todayKey={todayKey}
            timeFormat={settings.timeFormat}
          />
        </motion.div>

        <div className="lg:col-span-8 flex flex-col gap-3">
          {/* Upper sub-row: Water | Sleep | Move */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <motion.div variants={NAP_CARD_ITEM}>
              <WaterCard
                dateKey={todayKey}
                glasses={todayWater?.glasses ?? 0}
                target={settings.waterTarget}
                servingMl={settings.waterServingMl}
                onOpenHistory={onOpenInsights ? () => onOpenInsights('sections', 'fitness') : undefined}
              />
            </motion.div>
            <motion.div variants={NAP_CARD_ITEM}>
              <SleepCard
                dateKey={todayKey}
                todayHours={todaySleep?.hours ?? 0}
                target={settings.sleepTarget}
                avg7={sleepStats.avg}
                days={sleepStats.days}
                onOpenHistory={onOpenInsights ? () => onOpenInsights('sections', 'fitness') : undefined}
              />
            </motion.div>
            <motion.div variants={NAP_CARD_ITEM}>
              <MoveCard
                dateKey={todayKey}
                minutes={todayMove?.minutes ?? 0}
                target={settings.moveTargetMinutes}
                weeklySessions={weeklyExerciseSessions}
                weeklySessionTarget={settings.exerciseWeeklyTarget ?? 4}
                onOpenHistory={onOpenInsights ? () => onOpenInsights('sections', 'fitness') : undefined}
              />
            </motion.div>
          </div>

          {/* Lower sub-row: Habits | Reading | Check-in */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 flex-1">
            <motion.div variants={NAP_CARD_ITEM} className="sm:col-span-6">
              <HabitsCard
                habits={data.habits}
                completions={data.habitCompletions}
                todayKey={todayKey}
                weekKeys={weekKeys}
              />
            </motion.div>
            <motion.div variants={NAP_CARD_ITEM} className="sm:col-span-3">
              <ReadingCard
                dateKey={todayKey}
                pagesToday={todayReading?.pages ?? 0}
                pagesThisWeek={pagesThisWeek}
                target={settings.readingTargetPages}
                bookTitle={settings.currentBookTitle}
                activeBooks={activeReadingBooks}
                onOpenLibrary={onOpenInsights ? () => onOpenInsights('sections', 'reading') : undefined}
              />
            </motion.div>
            <motion.div variants={NAP_CARD_ITEM} className="sm:col-span-3">
              <CheckInCard
                dateKey={todayKey}
                mood={todayCheckIn?.mood ?? null}
                energy={todayCheckIn?.energy ?? null}
                onOpenHistory={onOpenInsights ? () => onOpenInsights('sections', 'fitness') : undefined}
              />
            </motion.div>
          </div>
        </div>
      </div>

      {/* Row 4: The List | Streaks | One Line a Day | 2027 STEADY */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        <motion.div variants={NAP_CARD_ITEM} className="lg:col-span-4">
          <TheListCard items={listTasks} todayKey={todayKey} />
        </motion.div>
        <motion.div variants={NAP_CARD_ITEM} className="lg:col-span-3">
          <StreaksCard trackers={data.streakTrackers} logs={data.streakLogs} todayKey={todayKey} />
        </motion.div>
        <motion.div variants={NAP_CARD_ITEM} className="lg:col-span-3">
          <OneLineADayCard todayKey={todayKey} entries={data.dailyLines} />
        </motion.div>
        <motion.div variants={NAP_CARD_ITEM} className="lg:col-span-2">
          <WordOfYearCard
            year={settings.activeYear}
            word={settings.wordOfTheYear}
            featuredGoal={featuredGoal}
            onOpenYear={() => onNavigate('year')}
          />
        </motion.div>
      </div>
    </motion.div>
  );
}
