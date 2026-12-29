import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Copy,
  Plus,
  Star,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { db, createId } from '../../db/database';
import {
  buildYearActivityMap,
  computeGoalProgress,
  getLifeWheelSummary,
  type DayActivitySummary,
} from '../../lib/analytics';
import { getTodayKey } from '../../lib/dates';
import type { AnnualGoal, AppSettings, GoalCategory, LifeWheelScore } from '../../types/models';
import { useToast } from '../../components/ui/ToastProvider';
import { LifeWheelRadar } from './LifeWheelRadar';
import { AnnualHeatmap } from './AnnualHeatmap';

interface YearViewProps {
  settings: AppSettings;
}

const GOAL_CATEGORIES: GoalCategory[] = [
  'Health',
  'Career',
  'Finance',
  'Relationships',
  'Personal Growth',
  'Education',
  'Travel',
  'Other',
];

const WHEEL_DEFAULTS = [
  ['body', 'Body'],
  ['mind', 'Mind'],
  ['work', 'Work'],
  ['money', 'Money'],
  ['love', 'Love'],
  ['family', 'Family'],
  ['fun', 'Fun'],
  ['growth', 'Growth'],
];

export function YearView({ settings }: YearViewProps) {
  const [year, setYear] = useState(settings.activeYear);
  const currentCalendarYear = new Date().getFullYear();
  const [heatmapYear, setHeatmapYear] = useState(currentCalendarYear);
  const [editingWord, setEditingWord] = useState(false);
  const [wordDraft, setWordDraft] = useState(settings.wordOfTheYear);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<AnnualGoal | null>(null);
  const [newMilestoneText, setNewMilestoneText] = useState<Record<string, string>>({});
  const [selectedDay, setSelectedDay] = useState<DayActivitySummary | null>(null);
  const { pushToast } = useToast();

  // Goal form state
  const [gTitle, setGTitle] = useState('');
  const [gDesc, setGDesc] = useState('');
  const [gCategory, setGCategory] = useState<GoalCategory>('Health');
  const [gDeadline, setGDeadline] = useState(`${year}-12-31`);

  const data = useLiveQuery(async () => {
    const [
      goals,
      wheelScores,
      habits,
      habitCompletions,
      tasks,
      waterLogs,
      sleepLogs,
      moveLogs,
      readingLogs,
      dailyLines,
      checkIns,
    ] = await Promise.all([
      db.annualGoals.where('year').equals(year).toArray(),
      db.lifeWheelScores.where('year').equals(year).toArray(),
      db.habits.toArray(),
      db.habitCompletions.toArray(),
      db.tasks.toArray(),
      db.waterLogs.toArray(),
      db.sleepLogs.toArray(),
      db.moveLogs.toArray(),
      db.readingLogs.toArray(),
      db.dailyLines.toArray(),
      db.checkIns.toArray(),
    ]);
    return {
      goals,
      wheelScores,
      habits,
      habitCompletions,
      tasks,
      waterLogs,
      sleepLogs,
      moveLogs,
      readingLogs,
      dailyLines,
      checkIns,
    };
  }, [year]);

  const wheelItems: LifeWheelScore[] = useMemo(() => {
    const existing = data?.wheelScores ?? [];
    if (existing.length > 0) {
      return [...existing].sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return WHEEL_DEFAULTS.map(([key, label], idx) => ({
      id: `${year}_${key}`,
      year,
      key,
      label,
      score: 0,
      sortOrder: idx,
      updatedAt: new Date().toISOString(),
    }));
  }, [data?.wheelScores, year]);

  const wheelSummary = useMemo(() => getLifeWheelSummary(wheelItems), [wheelItems]);

  const heatmap = useMemo(() => {
    if (!data) return { days: [], loggedDaysCount: 0 };
    return buildYearActivityMap({
      year: heatmapYear,
      habits: data.habits,
      habitCompletions: data.habitCompletions,
      tasks: data.tasks,
      waterLogs: data.waterLogs,
      sleepLogs: data.sleepLogs,
      moveLogs: data.moveLogs,
      readingLogs: data.readingLogs,
      dailyLines: data.dailyLines,
      checkIns: data.checkIns,
    });
  }, [data, heatmapYear]);

  const updateWheelScore = async (item: LifeWheelScore, nextScore: number) => {
    await db.lifeWheelScores.put({
      ...item,
      score: Math.max(1, Math.min(10, nextScore)),
      updatedAt: new Date().toISOString(),
    });
  };

  const commitWord = async () => {
    setEditingWord(false);
    const clean = wordDraft.trim().toUpperCase();
    if (!clean) {
      setWordDraft(settings.wordOfTheYear);
      return;
    }
    await db.settings.update('default', { wordOfTheYear: clean, updatedAt: new Date().toISOString() });
  };

  const handleCopyPrompt = async () => {
    const goalsList = (data?.goals ?? []).map((g) => `- ${g.title} (${g.category}, ${computeGoalProgress(g)}%)`).join('\n');
    const wheelList = wheelItems.map((w) => `- ${w.label}: ${w.score}/10`).join('\n');
    const summary = `# ${year} Plan — Word: ${settings.wordOfTheYear}\n\n## Life Wheel (avg ${wheelSummary.average})\n${wheelList}\n\n## Goals\n${goalsList || '(none yet)'}\n\nLowest right now: ${wheelSummary.lowest?.label ?? 'N/A'}. Suggest 3 practical weekly habits to raise it.`;
    try {
      await navigator.clipboard.writeText(summary);
      pushToast({ text: 'Copied annual summary to clipboard.', variant: 'success' });
    } catch {
      pushToast({ text: 'Clipboard unavailable in this browser.', variant: 'error' });
    }
  };

  const openCreateGoal = () => {
    setEditingGoal(null);
    setGTitle('');
    setGDesc('');
    setGCategory('Health');
    setGDeadline(`${year}-12-31`);
    setGoalModalOpen(true);
  };

  const openEditGoal = (g: AnnualGoal) => {
    setEditingGoal(g);
    setGTitle(g.title);
    setGDesc(g.description);
    setGCategory(g.category);
    setGDeadline(g.deadline);
    setGoalModalOpen(true);
  };

  const saveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = gTitle.trim();
    if (!clean) return;
    const nowIso = new Date().toISOString();
    if (editingGoal) {
      await db.annualGoals.update(editingGoal.id, {
        title: clean,
        description: gDesc.trim(),
        category: gCategory,
        deadline: gDeadline,
        updatedAt: nowIso,
      });
      pushToast({ text: 'Goal updated.', variant: 'success' });
    } else {
      await db.annualGoals.add({
        id: createId('goal'),
        year,
        title: clean,
        description: gDesc.trim(),
        category: gCategory,
        deadline: gDeadline,
        progress: 0,
        milestones: [],
        completed: false,
        featured: (data?.goals.length ?? 0) === 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      pushToast({ text: `Added ${year} goal "${clean}".`, variant: 'success' });
    }
    setGoalModalOpen(false);
  };

  const deleteGoal = async (id: string) => {
    await db.annualGoals.delete(id);
    setGoalModalOpen(false);
    pushToast({ text: 'Goal deleted.', variant: 'default' });
  };

  const setFeatured = async (goal: AnnualGoal) => {
    const all = await db.annualGoals.where('year').equals(year).toArray();
    for (const g of all) {
      await db.annualGoals.update(g.id, { featured: g.id === goal.id });
    }
    pushToast({ text: `"${goal.title}" pinned to Today dashboard.`, variant: 'success' });
  };

  const toggleMilestone = async (goal: AnnualGoal, msId: string) => {
    const milestones = goal.milestones.map((m) =>
      m.id === msId ? { ...m, completed: !m.completed } : m
    );
    const updated = { ...goal, milestones };
    const progress = computeGoalProgress(updated);
    await db.annualGoals.update(goal.id, {
      milestones,
      progress,
      completed: milestones.length > 0 && milestones.every((m) => m.completed),
      updatedAt: new Date().toISOString(),
    });
  };

  const addMilestone = async (goal: AnnualGoal) => {
    const txt = (newMilestoneText[goal.id] ?? '').trim();
    if (!txt) return;
    const milestones = [...goal.milestones, { id: createId('ms'), title: txt, completed: false }];
    await db.annualGoals.update(goal.id, {
      milestones,
      progress: computeGoalProgress({ ...goal, milestones, completed: false }),
      completed: false,
      updatedAt: new Date().toISOString(),
    });
    setNewMilestoneText((prev) => ({ ...prev, [goal.id]: '' }));
  };

  const goals = data?.goals ?? [];
  const filteredGoals = (
    categoryFilter === 'All' ? goals : goals.filter((g) => g.category === categoryFilter)
  ).sort((a, b) => (a.priorityRank ?? 99) - (b.priorityRank ?? 99) || Number(a.section === 'additional') - Number(b.section === 'additional'));
  const completedGoalsCount = goals.filter((g) => g.completed).length;

  return (
    <div className="space-y-3">
      {/* Top Hero + Life Wheel row matching year_dashboard_crop.png */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left Column: Hero Card + Sliders Card */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <section className="nap-card-hero p-5 flex flex-col justify-between min-h-[168px]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous year"
                    onClick={() => setYear((y) => y - 1)}
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-black/25 text-white hover:bg-black/40 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-display text-xl font-bold tracking-[0.14em] text-[#E6FAEB] tabular-nums">
                    {year}
                  </span>
                  <button
                    type="button"
                    aria-label="Next year"
                    onClick={() => setYear((y) => y + 1)}
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-black/25 text-white hover:bg-black/40 cursor-pointer"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {editingWord ? (
                  <input
                    autoFocus
                    value={wordDraft}
                    onChange={(e) => setWordDraft(e.target.value)}
                    onBlur={() => void commitWord()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void commitWord();
                      if (e.key === 'Escape') setEditingWord(false);
                    }}
                    className="mt-1 rounded-lg bg-black/30 px-2 py-0.5 font-display text-5xl font-extrabold uppercase tracking-wide text-white outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setWordDraft(settings.wordOfTheYear);
                      setEditingWord(true);
                    }}
                    className="mt-1 font-display text-5xl sm:text-6xl font-extrabold uppercase leading-none tracking-wide text-[var(--nap-root-grad-a)] cursor-pointer text-left"
                  >
                    {settings.wordOfTheYear || 'SET YOUR WORD'}
                  </button>
                )}
              </div>

              <div className="text-right">
                <div className="font-display text-3xl font-bold text-[var(--nap-text-main)] tabular-nums">
                  {completedGoalsCount}/{goals.length}
                </div>
                <div className="text-[11px] text-white/75">goals done</div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-white/85">
                Your word, wheel, and {year} goals — synced live with Today and Week.
              </p>
              <button
                type="button"
                onClick={() => void handleCopyPrompt()}
                className="inline-flex items-center gap-1.5 rounded-full bg-black/30 hover:bg-black/45 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer transition-colors"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Summary
              </button>
            </div>
          </section>

          {/* Segmented Sliders Card matching reference video */}
          <section className="nap-card p-5 flex-1">
            <div className="flex items-center justify-between mb-3">
              <div className="nap-card-label">
                <span className="nap-icon-badge">
                  <Compass className="h-3 w-3" />
                </span>
                Life Wheel Scores
              </div>
              <span className="text-[11px] text-[var(--nap-text-secondary)]">slide a bar or drag the wheel</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
              {wheelItems.map((item) => (
                <div key={item.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--nap-text-main)]">{item.label}</span>
                    <span className="font-display text-lg font-bold text-[var(--nap-text-main)] tabular-nums leading-none">
                      {item.score > 0 ? item.score : '—'}
                    </span>
                  </div>
                  <div className="grid grid-cols-10 gap-1">
                    {Array.from({ length: 10 }, (_, idx) => {
                      const val = idx + 1;
                      const filled = val <= item.score;
                      return (
                        <button
                          key={val}
                          type="button"
                          aria-label={`Set ${item.label} to ${val}`}
                          onClick={() => void updateWheelScore(item, val)}
                          className={`h-2.5 rounded-[3px] transition-all cursor-pointer ${
                            filled
                              ? 'bg-[var(--nap-accent-soft)] shadow-[0_0_8px_rgba(var(--nap-accent-rgb),0.75)]'
                              : 'bg-white/[0.10] hover:bg-[var(--nap-accent)]/35'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: Interactive Draggable Radar Chart */}
        <section className="lg:col-span-5 nap-card p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="nap-card-label">
              <span className="nap-icon-badge">
                <Compass className="h-3 w-3" />
              </span>
              Life Wheel
            </div>
            <span className="text-xs font-medium text-[var(--nap-text-secondary)] tabular-nums">
              {wheelSummary.ratedCount > 0 ? `avg ${wheelSummary.average}` : 'not rated'}
            </span>
          </div>

          <div className="my-2 flex-1 flex items-center justify-center">
            <LifeWheelRadar
              scores={wheelItems}
              onChangeScore={(item, next) => void updateWheelScore(item, next)}
            />
          </div>

          <p className="text-xs text-[var(--nap-text-secondary)]">
            {wheelSummary.lowest ? (
              <>
                Lowest right now:{' '}
                <strong className="text-[var(--nap-text-main)]">{wheelSummary.lowest.label}</strong> ({wheelSummary.lowest.score}/10). Start there.
              </>
            ) : (
              'Click any bar or drag on the wheel to rate your life areas.'
            )}
          </p>
        </section>
      </div>

      {/* Annual Activity Heatmap matching year_dashboard_crop.png */}
      <AnnualHeatmap
        year={heatmapYear}
        days={heatmap.days}
        loggedDaysCount={heatmap.loggedDaysCount}
        onSelectDay={setSelectedDay}
        onChangeYear={setHeatmapYear}
      />

      {/* Annual Goals & Milestones */}
      <section className="nap-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="nap-card-label">
            <span className="nap-icon-badge">
              <Target className="h-3 w-3" />
            </span>
            {year} Goals
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1">
              {['All', ...GOAL_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                    categoryFilter === cat
                      ? 'bg-[var(--nap-accent-soft)] text-[var(--nap-bg-canvas)]'
                      : 'bg-white/[0.04] text-[var(--nap-text-secondary)] hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={openCreateGoal}
              className="nap-glow-btn inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Goal
            </button>
          </div>
        </div>

        {filteredGoals.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/10 py-10 flex flex-col items-center gap-2 text-center">
            <p className="text-xs font-medium text-[var(--nap-text-secondary)]">No goals yet for {year}.</p>
            <button
              type="button"
              onClick={openCreateGoal}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--nap-accent)]/35 bg-[var(--nap-accent)]/10 px-3.5 py-1.5 text-xs font-semibold text-[var(--nap-accent-bright)] hover:bg-[var(--nap-accent)]/20 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Define your first goal
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredGoals.map((goal) => {
              const pct = computeGoalProgress(goal);
              return (
                <article
                  key={goal.id}
                  className="rounded-2xl border border-white/10 bg-black/25 p-4 flex flex-col gap-3 hover:border-[var(--nap-accent)]/35 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        {goal.priorityRank && (
                          <span className="rounded-full bg-white/15 border border-white/25 px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                            P{goal.priorityRank}
                          </span>
                        )}
                        <span className="rounded-full bg-[var(--nap-accent)]/15 border border-[var(--nap-accent)]/30 px-2 py-0.5 text-[10px] font-semibold text-[var(--nap-accent-bright)]">
                          {goal.category}
                        </span>
                        {goal.status === 'optional' ? (
                          <span className="rounded-full bg-[#EAB4BF]/15 border border-[#EAB4BF]/30 px-2 py-0.5 text-[10px] font-semibold text-[#F2C3CE]">
                            Optional
                          </span>
                        ) : goal.status === 'not_started' && pct === 0 ? (
                          <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] text-[var(--nap-text-secondary)]">
                            Not started
                          </span>
                        ) : null}
                        <span className="text-[11px] text-[var(--nap-text-muted)] tabular-nums">
                          {goal.deadline ? `due ${goal.deadline}` : 'unconfirmed / open'}
                        </span>
                      </div>
                      <h3 className={`text-sm font-semibold ${goal.completed ? 'line-through text-[var(--nap-text-secondary)]' : 'text-[var(--nap-text-main)]'}`}>
                        {goal.title}
                      </h3>
                      {goal.description && (
                        <p className="mt-0.5 text-xs text-[var(--nap-text-secondary)]">{goal.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        title={goal.featured ? 'Pinned on Today card' : 'Pin to Today card'}
                        onClick={() => void setFeatured(goal)}
                        className={`rounded-lg p-1.5 cursor-pointer ${
                          goal.featured ? 'text-[var(--nap-accent-bright)]' : 'text-[var(--nap-text-muted)] hover:text-[var(--nap-accent-bright)]'
                        }`}
                      >
                        <Star className={`h-4 w-4 ${goal.featured ? 'fill-[var(--nap-accent-bright)]' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditGoal(goal)}
                        className="rounded-lg px-2 py-1 text-[11px] text-[var(--nap-text-secondary)] hover:bg-white/5 hover:text-white cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="text-[var(--nap-text-secondary)]">Progress</span>
                      <span className="font-semibold text-[var(--nap-accent-bright)] tabular-nums">{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[var(--nap-accent)] to-[var(--nap-accent-soft)] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Milestones */}
                  <ul className="space-y-1">
                    {goal.milestones.map((ms) => (
                      <li key={ms.id} className="flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => void toggleMilestone(goal, ms.id)}
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border cursor-pointer ${
                            ms.completed
                              ? 'border-[var(--nap-accent-bright)] bg-[var(--nap-accent)] text-[var(--nap-accent-ink)]'
                              : 'border-white/30 hover:border-[var(--nap-accent-bright)]'
                          }`}
                        >
                          {ms.completed && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </button>
                        <span className={ms.completed ? 'line-through text-[var(--nap-text-muted)]' : 'text-[var(--nap-text-main)]'}>
                          {ms.title}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex gap-1.5 mt-auto">
                    <input
                      value={newMilestoneText[goal.id] ?? ''}
                      onChange={(e) =>
                        setNewMilestoneText((prev) => ({ ...prev, [goal.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void addMilestone(goal);
                        }
                      }}
                      placeholder="Add milestone..."
                      className="nap-pill-input flex-1 rounded-lg px-2.5 py-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => void addMilestone(goal)}
                      className="rounded-lg border border-[var(--nap-accent)]/30 bg-[var(--nap-accent)]/10 px-2.5 py-1 text-xs font-medium text-[var(--nap-accent-bright)] hover:bg-[var(--nap-accent)]/20 cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Day Activity Drawer/Modal */}
      {selectedDay && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedDay(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-[var(--nap-accent)]/30 bg-[var(--nap-bg-modal)] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold uppercase tracking-wide">
                {selectedDay.date}
                {selectedDay.date === getTodayKey() && (
                  <span className="ml-2 text-xs text-[var(--nap-accent-bright)]">Today</span>
                )}
              </h3>
              <button type="button" onClick={() => setSelectedDay(null)} className="text-[var(--nap-text-secondary)] cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-white/[0.04] p-3">
                <div className="text-[var(--nap-text-muted)]">Habits</div>
                <div className="font-display text-xl font-bold text-[var(--nap-text-main)] tabular-nums">
                  {selectedDay.habitsDone}/{selectedDay.habitsTotal}
                </div>
              </div>
              <div className="rounded-xl bg-white/[0.04] p-3">
                <div className="text-[var(--nap-text-muted)]">Tasks Done</div>
                <div className="font-display text-xl font-bold text-[var(--nap-text-main)] tabular-nums">
                  {selectedDay.tasksDone}
                </div>
              </div>
              <div className="rounded-xl bg-white/[0.04] p-3">
                <div className="text-[var(--nap-text-muted)]">Water</div>
                <div className="font-display text-xl font-bold text-[var(--nap-text-main)] tabular-nums">
                  {selectedDay.waterGlasses} glasses
                </div>
              </div>
              <div className="rounded-xl bg-white/[0.04] p-3">
                <div className="text-[var(--nap-text-muted)]">Sleep</div>
                <div className="font-display text-xl font-bold text-[var(--nap-text-main)] tabular-nums">
                  {selectedDay.sleepHours > 0 ? `${selectedDay.sleepHours}h` : '—'}
                </div>
              </div>
              <div className="rounded-xl bg-white/[0.04] p-3">
                <div className="text-[var(--nap-text-muted)]">Movement</div>
                <div className="font-display text-xl font-bold text-[var(--nap-text-main)] tabular-nums">
                  {selectedDay.moveMinutes} min
                </div>
              </div>
              <div className="rounded-xl bg-white/[0.04] p-3">
                <div className="text-[var(--nap-text-muted)]">Reading</div>
                <div className="font-display text-xl font-bold text-[var(--nap-text-main)] tabular-nums">
                  {selectedDay.readingPages} pages
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="rounded-xl border border-white/15 px-4 py-1.5 text-xs text-[var(--nap-text-main)] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Goal Create/Edit Modal */}
      {goalModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setGoalModalOpen(false)}
        >
          <form
            onSubmit={saveGoal}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[var(--nap-accent)]/30 bg-[var(--nap-bg-modal)] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold uppercase">
                {editingGoal ? 'Edit Goal' : `New ${year} Goal`}
              </h3>
              <button type="button" onClick={() => setGoalModalOpen(false)} className="text-[var(--nap-text-secondary)] cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Goal Title</label>
              <input
                value={gTitle}
                onChange={(e) => setGTitle(e.target.value)}
                required
                placeholder="e.g., Launch my first indie app"
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Description</label>
              <textarea
                value={gDesc}
                onChange={(e) => setGDesc(e.target.value)}
                rows={2}
                placeholder="Why this matters and what success looks like..."
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm resize-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Category</label>
                <select
                  value={gCategory}
                  onChange={(e) => setGCategory(e.target.value as GoalCategory)}
                  className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm bg-[var(--nap-bg-deep)]"
                >
                  {GOAL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Deadline</label>
                <input
                  type="date"
                  value={gDeadline}
                  onChange={(e) => setGDeadline(e.target.value)}
                  className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex items-center justify-between pt-2">
              {editingGoal ? (
                <button
                  type="button"
                  onClick={() => void deleteGoal(editingGoal.id)}
                  className="inline-flex items-center gap-1 text-xs text-[#EAB4BF] hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setGoalModalOpen(false)}
                  className="rounded-xl border border-white/10 px-4 py-2 text-xs text-[var(--nap-text-main)] cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="nap-glow-btn rounded-xl px-4 py-2 text-xs cursor-pointer">
                  Save
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
