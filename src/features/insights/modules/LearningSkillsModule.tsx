import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Clock, Compass, Plus, Trash2 } from 'lucide-react';
import { db, createId } from '../../../db/database';
import { getTodayKey } from '../../../lib/dates';
import {
  buildItemDurationBreakdown,
  filterByRange,
  formatMinutesCompact,
  formatShortDateLabel,
  type InsightsRange,
} from '../../../lib/insightsAnalytics';
import type { InsightItem, InsightItemStatus, ModuleTabId } from '../../../types/models';
import { useToast } from '../../../components/ui/ToastProvider';
import { ModuleShell } from '../shared/ModuleShell';
import { SectionNotesPanel } from '../shared/SectionNotesPanel';
import { ArtLearning } from '../../../components/art/Illustrations';
import { DistributionBarChart, MetricAreaChart } from '../shared/TrendCharts';

interface LearningSkillsModuleProps {
  enabled: boolean;
  onToggleEnabled: () => void;
  onBack?: () => void;
}

const SECTION_ID = 'learning';

export function LearningSkillsModule({
  enabled,
  onToggleEnabled,
  onBack,
}: LearningSkillsModuleProps) {
  const [tab, setTab] = useState<ModuleTabId>('workspace');
  const [range, setRange] = useState<InsightsRange>('30d');
  const [skillTitle, setSkillTitle] = useState('');
  const [skillStage, setSkillStage] = useState('');
  const [practiceSkillId, setPracticeSkillId] = useState('');
  const [practiceSummary, setPracticeSummary] = useState('');
  const [practiceMinutes, setPracticeMinutes] = useState('30');
  const [practiceDate, setPracticeDate] = useState(() => getTodayKey());
  const [subKind, setSubKind] = useState<'resource' | 'milestone'>('milestone');
  const [subTitle, setSubTitle] = useState('');
  const [subSkillId, setSubSkillId] = useState('');
  const { pushToast } = useToast();
  const todayKey = getTodayKey();

  const items = useLiveQuery(
    () => db.insightItems.where('sectionId').equals(SECTION_ID).toArray(),
    []
  ) ?? [];
  const logs = useLiveQuery(
    () => db.activityLogs.where('sectionId').equals(SECTION_ID).toArray(),
    []
  ) ?? [];

  const skills = useMemo(() => items.filter((i) => i.kind === 'skill'), [items]);
  const milestonesAndResources = useMemo(
    () => items.filter((i) => i.kind === 'milestone' || i.kind === 'resource'),
    [items]
  );

  const scopedLogs = useMemo(() => filterByRange(logs, range, todayKey), [logs, range, todayKey]);
  const totalMinutes = useMemo(
    () => scopedLogs.reduce((acc, l) => acc + (l.durationMinutes ?? 0), 0),
    [scopedLogs]
  );
  const skillBreakdown = useMemo(
    () => buildItemDurationBreakdown(scopedLogs, items, 'skill'),
    [scopedLogs, items]
  );
  const dailySeries = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of scopedLogs) {
      map.set(l.date, (map.get(l.date) ?? 0) + (l.durationMinutes ?? 0));
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, value]) => ({ date, label: formatShortDateLabel(date), value }));
  }, [scopedLogs]);

  const addSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = skillTitle.trim();
    if (!clean) return;
    const nowIso = new Date().toISOString();
    await db.insightItems.add({
      id: createId('skl'),
      sectionId: SECTION_ID,
      kind: 'skill',
      title: clean,
      stage: skillStage.trim() || undefined,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    setSkillTitle('');
    setSkillStage('');
    pushToast({ text: `Added skill "${clean}".`, variant: 'success' });
  };

  const addSubItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = subTitle.trim();
    if (!clean) return;
    const nowIso = new Date().toISOString();
    await db.insightItems.add({
      id: createId('lrn'),
      sectionId: SECTION_ID,
      kind: subKind,
      title: clean,
      parentId: subSkillId || undefined,
      status: 'planned',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    setSubTitle('');
    pushToast({ text: `Added ${subKind}.`, variant: 'success' });
  };

  const logPractice = async (e: React.FormEvent) => {
    e.preventDefault();
    const minutes = Math.max(0, Number(practiceMinutes) || 0);
    const skill = skills.find((s) => s.id === practiceSkillId);
    const title = practiceSummary.trim() || skill?.title || 'Practice session';
    await db.activityLogs.add({
      id: createId('log'),
      sectionId: SECTION_ID,
      itemId: practiceSkillId || undefined,
      date: practiceDate || todayKey,
      kind: 'session',
      title,
      durationMinutes: minutes || undefined,
      createdAt: new Date().toISOString(),
    });
    setPracticeSummary('');
    pushToast({ text: `Logged practice${minutes ? ` (${minutes}m)` : ''}.`, variant: 'success' });
  };

  const updateItem = async (item: InsightItem, patch: Partial<InsightItem>) => {
    await db.insightItems.update(item.id, { ...patch, updatedAt: new Date().toISOString() });
  };

  const removeItem = async (id: string) => {
    await db.insightItems.delete(id);
    pushToast({ text: 'Removed item.', variant: 'default' });
  };

  const removeLog = async (id: string) => {
    const snap = await db.activityLogs.get(id);
    await db.activityLogs.delete(id);
    if (snap) {
      pushToast({
        text: `Deleted "${snap.title}".`,
        variant: 'undo',
        onUndo: async () => {
          await db.activityLogs.put(snap);
        },
      });
    }
  };

  const skillName = (id?: string) => skills.find((s) => s.id === id)?.title;

  return (
    <ModuleShell
      title="Learning & Skills"
      subtitle="Flexible skill-building space — track practice sessions, custom stages, resources, and milestones."
      icon={Compass}
      workspaceLabel="Skills"
      activeTab={tab}
      onChangeTab={setTab}
      onBack={onBack}
      enabled={enabled}
      onToggleEnabled={onToggleEnabled}
      headerRight={
        tab === 'overview' ? (
          <div className="inline-flex rounded-full border border-white/10 bg-black/25 p-0.5 text-[11px]">
            {(['7d', '30d', 'all'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-full px-2.5 py-1 font-semibold cursor-pointer ${
                  range === r ? 'nap-nav-active' : 'text-[var(--nap-text-secondary)]'
                }`}
              >
                {r === 'all' ? 'All' : r.toUpperCase()}
              </button>
            ))}
          </div>
        ) : undefined
      }
    >
      {tab === 'workspace' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-5 space-y-3">
            <form onSubmit={addSkill} className="nap-card p-5 space-y-3">
              <div className="nap-card-label">
                <Plus className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />
                Add a Skill
              </div>
              <input
                value={skillTitle}
                onChange={(e) => setSkillTitle(e.target.value)}
                placeholder="e.g. Python, Astrophotography, Piano..."
                className="nap-pill-input w-full rounded-xl px-3 py-2 text-xs"
              />
              <div className="flex gap-2">
                <input
                  value={skillStage}
                  onChange={(e) => setSkillStage(e.target.value)}
                  placeholder="Your own stage label (optional)"
                  className="nap-pill-input flex-1 rounded-xl px-3 py-2 text-xs"
                />
                <button type="submit" className="nap-glow-btn rounded-xl px-4 py-2 text-xs cursor-pointer">
                  Add
                </button>
              </div>
            </form>

            <form onSubmit={logPractice} className="nap-card p-5 space-y-3">
              <div className="nap-card-label">
                <Clock className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />
                Log Practice Session
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={practiceSkillId}
                  onChange={(e) => setPracticeSkillId(e.target.value)}
                  className="nap-pill-input rounded-xl px-3 py-2 text-xs bg-[var(--nap-bg-deep)]"
                >
                  <option value="">General practice</option>
                  {skills.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={practiceDate}
                  onChange={(e) => setPracticeDate(e.target.value)}
                  className="nap-pill-input rounded-xl px-3 py-2 text-xs tabular-nums"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={practiceSummary}
                  onChange={(e) => setPracticeSummary(e.target.value)}
                  placeholder="What did you practise?"
                  className="nap-pill-input col-span-2 rounded-xl px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={practiceMinutes}
                  onChange={(e) => setPracticeMinutes(e.target.value)}
                  aria-label="Practice minutes"
                  className="nap-pill-input rounded-xl px-3 py-2 text-xs tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl border border-[var(--nap-accent)]/35 bg-[var(--nap-accent)]/12 py-2 text-xs font-semibold text-[var(--nap-accent-bright)] hover:bg-[var(--nap-accent)]/20 cursor-pointer"
              >
                Log Practice
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <section className="nap-card p-5 space-y-3">
              <h3 className="nap-card-label">Skills in Development ({skills.length})</h3>
              {skills.length === 0 ? (
                <div className="flex items-center gap-4 py-1">
                  <ArtLearning className="w-24 h-16 shrink-0 opacity-90" />
                  <p className="text-xs text-[var(--nap-text-muted)]">
                    Add any skill you are developing — each uses your own stage notes rather than a rigid uniform scale.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {skills.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl border border-white/[0.08] bg-black/20 p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[var(--nap-text-main)] truncate">
                            {s.title}
                          </div>
                          <div className="text-[11px] text-[var(--nap-accent-bright)]">
                            {s.stage || 'Stage unset'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void removeItem(s.id)}
                          aria-label={`Remove ${s.title}`}
                          className="text-[var(--nap-text-muted)] hover:text-[#EAB4BF] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <input
                        value={s.stage ?? ''}
                        onChange={(e) => void updateItem(s, { stage: e.target.value })}
                        placeholder="e.g. Beginner, Building fundamentals, Flowing..."
                        className="nap-pill-input w-full rounded-lg px-2.5 py-1 text-[11px]"
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="nap-card p-5 space-y-3">
              <h3 className="nap-card-label">Milestones & Resources ({milestonesAndResources.length})</h3>
              <form onSubmit={addSubItem} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  value={subTitle}
                  onChange={(e) => setSubTitle(e.target.value)}
                  placeholder="Add milestone or learning resource..."
                  className="nap-pill-input sm:col-span-5 rounded-xl px-3 py-2 text-xs"
                />
                <select
                  value={subSkillId}
                  onChange={(e) => setSubSkillId(e.target.value)}
                  className="nap-pill-input sm:col-span-3 rounded-xl px-2.5 py-2 text-xs bg-[var(--nap-bg-deep)]"
                >
                  <option value="">Any skill</option>
                  {skills.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
                <select
                  value={subKind}
                  onChange={(e) => setSubKind(e.target.value as 'resource' | 'milestone')}
                  className="nap-pill-input sm:col-span-2 rounded-xl px-2.5 py-2 text-xs bg-[var(--nap-bg-deep)]"
                >
                  <option value="milestone">Milestone</option>
                  <option value="resource">Resource</option>
                </select>
                <button
                  type="submit"
                  className="nap-glow-btn sm:col-span-2 rounded-xl px-3 py-2 text-xs cursor-pointer"
                >
                  Add
                </button>
              </form>

              {milestonesAndResources.length > 0 && (
                <ul className="space-y-1.5">
                  {milestonesAndResources.map((m) => (
                    <li
                      key={m.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-black/15 px-3 py-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            void updateItem(m, {
                              status: (m.status === 'completed' ? 'active' : 'completed') as InsightItemStatus,
                            })
                          }
                          aria-label={`Toggle ${m.title}`}
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border cursor-pointer ${
                            m.status === 'completed'
                              ? 'border-[var(--nap-accent-bright)] bg-[var(--nap-accent-bright)] text-[var(--nap-accent-ink)]'
                              : 'border-white/25 hover:border-[var(--nap-accent-bright)]'
                          }`}
                        >
                          {m.status === 'completed' && <Check className="h-3 w-3 stroke-[3]" />}
                        </button>
                        <div className="min-w-0 text-xs">
                          <span
                            className={
                              m.status === 'completed'
                                ? 'line-through text-[var(--nap-text-muted)]'
                                : 'text-[var(--nap-text-main)]'
                            }
                          >
                            {m.title}
                          </span>
                          <span className="ml-2 text-[10px] text-[var(--nap-text-muted)]">
                            {m.kind}
                            {skillName(m.parentId) ? ` · ${skillName(m.parentId)}` : ''}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void removeItem(m.id)}
                        className="text-[var(--nap-text-muted)] hover:text-[#EAB4BF] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      {tab === 'overview' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="nap-card p-4">
              <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">Practice time</div>
              <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-text-main)] tabular-nums">
                {formatMinutesCompact(totalMinutes)}
              </div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">{scopedLogs.length} sessions</div>
            </div>
            <div className="nap-card p-4">
              <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">Active skills</div>
              <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-text-main)] tabular-nums">
                {skills.length}
              </div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">
                {milestonesAndResources.filter((m) => m.kind === 'resource').length} resources
              </div>
            </div>
            <div className="nap-card p-4">
              <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">Milestones hit</div>
              <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-accent-bright)] tabular-nums">
                {milestonesAndResources.filter((m) => m.kind === 'milestone' && m.status === 'completed').length}
              </div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">
                of {milestonesAndResources.filter((m) => m.kind === 'milestone').length} milestones
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <section className="nap-card p-5 space-y-2.5">
              <h3 className="nap-card-label">Practice Activity Over Time</h3>
              <MetricAreaChart
                data={dailySeries}
                unit="min"
                emptyMessage="Log a practice session to visualize your consistency."
                gradientId="nap-learning-trend"
              />
            </section>
            <section className="nap-card p-5 space-y-2.5">
              <h3 className="nap-card-label">Time by Skill</h3>
              <DistributionBarChart
                data={skillBreakdown.map((b) => ({ name: b.name, value: b.minutes }))}
                unit="min"
                emptyMessage="Link practice sessions to skills to see where time goes."
              />
            </section>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <section className="nap-card p-5 space-y-3">
          <h3 className="nap-card-label">Practice History</h3>
          {logs.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--nap-text-muted)]">
              No practice sessions recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.07]">
              {[...logs]
                .sort((a, b) => `${b.date}_${b.createdAt}`.localeCompare(`${a.date}_${a.createdAt}`))
                .map((l) => (
                  <div key={l.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--nap-text-main)] truncate">{l.title}</div>
                      <div className="text-[11px] text-[var(--nap-text-muted)]">
                        {l.date}
                        {skillName(l.itemId) ? ` · ${skillName(l.itemId)}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {l.durationMinutes ? (
                        <span className="font-display text-lg font-bold text-[var(--nap-accent-bright)] tabular-nums">
                          {formatMinutesCompact(l.durationMinutes)}
                        </span>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => void removeLog(l.id)}
                        className="text-[var(--nap-text-muted)] hover:text-[#EAB4BF] cursor-pointer"
                        aria-label="Delete practice session"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </section>
      )}

      {tab === 'notes' && (
        <SectionNotesPanel
          sectionId={SECTION_ID}
          sectionLabel="Learning & Skills"
          defaultCategory="Intentions"
          placeholder="Breakthroughs, techniques to revisit, curated links, practice notes..."
        />
      )}
    </ModuleShell>
  );
}
