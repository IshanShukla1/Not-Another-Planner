import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Briefcase, Check, Clock, Plus, Trash2 } from 'lucide-react';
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
import { ArtWork } from '../../../components/art/Illustrations';
import { DistributionBarChart, MetricAreaChart } from '../shared/TrendCharts';

interface WorkModuleProps {
  enabled: boolean;
  onToggleEnabled: () => void;
  onBack?: () => void;
}

const SECTION_ID = 'work';

export function WorkModule({ enabled, onToggleEnabled, onBack }: WorkModuleProps) {
  const [tab, setTab] = useState<ModuleTabId>('workspace');
  const [range, setRange] = useState<InsightsRange>('30d');
  const [projectTitle, setProjectTitle] = useState('');
  const [projectTarget, setProjectTarget] = useState('');
  const [deliverableTitle, setDeliverableTitle] = useState('');
  const [deliverableProjectId, setDeliverableProjectId] = useState('');
  const [deliverableKind, setDeliverableKind] = useState<'deliverable' | 'milestone'>('deliverable');

  const [sessionProjectId, setSessionProjectId] = useState('');
  const [sessionSummary, setSessionSummary] = useState('');
  const [sessionMinutes, setSessionMinutes] = useState('60');
  const [sessionDate, setSessionDate] = useState(() => getTodayKey());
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

  const projects = useMemo(() => items.filter((i) => i.kind === 'project'), [items]);
  const deliverables = useMemo(
    () => items.filter((i) => i.kind === 'deliverable' || i.kind === 'milestone'),
    [items]
  );

  const scopedLogs = useMemo(() => filterByRange(logs, range, todayKey), [logs, range, todayKey]);
  const totalMinutes = useMemo(
    () => scopedLogs.reduce((acc, l) => acc + (l.durationMinutes ?? 0), 0),
    [scopedLogs]
  );
  const projectBreakdown = useMemo(
    () => buildItemDurationBreakdown(scopedLogs, items, 'project'),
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

  const addProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = projectTitle.trim();
    if (!clean) return;
    const nowIso = new Date().toISOString();
    await db.insightItems.add({
      id: createId('proj'),
      sectionId: SECTION_ID,
      kind: 'project',
      title: clean,
      status: 'active',
      targetDate: projectTarget || undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    setProjectTitle('');
    setProjectTarget('');
    pushToast({ text: `Created project "${clean}".`, variant: 'success' });
  };

  const addDeliverable = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = deliverableTitle.trim();
    if (!clean) return;
    const nowIso = new Date().toISOString();
    await db.insightItems.add({
      id: createId('deliv'),
      sectionId: SECTION_ID,
      kind: deliverableKind,
      title: clean,
      parentId: deliverableProjectId || undefined,
      status: 'planned',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    setDeliverableTitle('');
    pushToast({ text: `Added ${deliverableKind} "${clean}".`, variant: 'success' });
  };

  const logWorkSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const minutes = Math.max(0, Number(sessionMinutes) || 0);
    const proj = projects.find((p) => p.id === sessionProjectId);
    const title = sessionSummary.trim() || proj?.title || 'Work session';
    await db.activityLogs.add({
      id: createId('log'),
      sectionId: SECTION_ID,
      itemId: sessionProjectId || undefined,
      date: sessionDate || todayKey,
      kind: 'session',
      title,
      durationMinutes: minutes || undefined,
      createdAt: new Date().toISOString(),
    });
    setSessionSummary('');
    pushToast({ text: `Logged work session${minutes ? ` (${minutes}m)` : ''}.`, variant: 'success' });
  };

  const setItemStatus = async (item: InsightItem, status: InsightItemStatus) => {
    await db.insightItems.update(item.id, { status, updatedAt: new Date().toISOString() });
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

  const projectName = (id?: string) => projects.find((p) => p.id === id)?.title;

  return (
    <ModuleShell
      title="Work"
      subtitle="Project-oriented workspace for active work, deliverables, milestones, and focused sessions."
      icon={Briefcase}
      workspaceLabel="Projects"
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
            <form onSubmit={addProject} className="nap-card p-5 space-y-3">
              <div className="nap-card-label">
                <Plus className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />
                New Project
              </div>
              <input
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder="Project name..."
                className="nap-pill-input w-full rounded-xl px-3 py-2 text-xs"
              />
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={projectTarget}
                  onChange={(e) => setProjectTarget(e.target.value)}
                  aria-label="Target date (optional)"
                  className="nap-pill-input flex-1 rounded-xl px-3 py-2 text-xs tabular-nums"
                />
                <button type="submit" className="nap-glow-btn rounded-xl px-4 py-2 text-xs cursor-pointer">
                  Create
                </button>
              </div>
            </form>

            <form onSubmit={logWorkSession} className="nap-card p-5 space-y-3">
              <div className="nap-card-label">
                <Clock className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />
                Log Work Session
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={sessionProjectId}
                  onChange={(e) => setSessionProjectId(e.target.value)}
                  className="nap-pill-input rounded-xl px-3 py-2 text-xs bg-[var(--nap-bg-deep)]"
                >
                  <option value="">General work</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="nap-pill-input rounded-xl px-3 py-2 text-xs tabular-nums"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={sessionSummary}
                  onChange={(e) => setSessionSummary(e.target.value)}
                  placeholder="What did you ship or advance?"
                  className="nap-pill-input col-span-2 rounded-xl px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={sessionMinutes}
                  onChange={(e) => setSessionMinutes(e.target.value)}
                  aria-label="Duration in minutes"
                  className="nap-pill-input rounded-xl px-3 py-2 text-xs tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl border border-[var(--nap-accent)]/35 bg-[var(--nap-accent)]/12 py-2 text-xs font-semibold text-[var(--nap-accent-bright)] hover:bg-[var(--nap-accent)]/20 cursor-pointer"
              >
                Log Session
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <section className="nap-card p-5 space-y-3">
              <h3 className="nap-card-label">Active & Saved Projects ({projects.length})</h3>
              {projects.length === 0 ? (
                <div className="flex items-center gap-4 py-1">
                  <ArtWork className="w-24 h-16 shrink-0 opacity-90" />
                  <p className="text-xs text-[var(--nap-text-muted)]">
                    No projects yet — add a project to track milestones, deliverables, and hours.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {projects.map((p) => {
                    const childCount = deliverables.filter((d) => d.parentId === p.id).length;
                    const childDone = deliverables.filter(
                      (d) => d.parentId === p.id && d.status === 'completed'
                    ).length;
                    return (
                      <div
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-black/20 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[var(--nap-text-main)] truncate">
                            {p.title}
                          </div>
                          <div className="text-[11px] text-[var(--nap-text-muted)] tabular-nums">
                            {childCount > 0 ? `${childDone}/${childCount} deliverables` : 'No deliverables yet'}
                            {p.targetDate ? ` · target ${p.targetDate}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <select
                            value={p.status}
                            onChange={(e) => void setItemStatus(p, e.target.value as InsightItemStatus)}
                            className="nap-pill-input rounded-lg px-2 py-1 text-[10px] bg-[var(--nap-bg-deep)]"
                          >
                            <option value="planned">Planned</option>
                            <option value="active">Active</option>
                            <option value="paused">Paused</option>
                            <option value="completed">Shipped</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => void removeItem(p.id)}
                            aria-label={`Delete project ${p.title}`}
                            className="p-1 text-[var(--nap-text-muted)] hover:text-[#EAB4BF] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="nap-card p-5 space-y-3">
              <h3 className="nap-card-label">Deliverables & Milestones ({deliverables.length})</h3>
              <form onSubmit={addDeliverable} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  value={deliverableTitle}
                  onChange={(e) => setDeliverableTitle(e.target.value)}
                  placeholder="Add deliverable or milestone..."
                  className="nap-pill-input sm:col-span-5 rounded-xl px-3 py-2 text-xs"
                />
                <select
                  value={deliverableProjectId}
                  onChange={(e) => setDeliverableProjectId(e.target.value)}
                  className="nap-pill-input sm:col-span-3 rounded-xl px-2.5 py-2 text-xs bg-[var(--nap-bg-deep)]"
                >
                  <option value="">No project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
                <select
                  value={deliverableKind}
                  onChange={(e) => setDeliverableKind(e.target.value as 'deliverable' | 'milestone')}
                  className="nap-pill-input sm:col-span-2 rounded-xl px-2.5 py-2 text-xs bg-[var(--nap-bg-deep)]"
                >
                  <option value="deliverable">Deliverable</option>
                  <option value="milestone">Milestone</option>
                </select>
                <button
                  type="submit"
                  className="nap-glow-btn sm:col-span-2 rounded-xl px-3 py-2 text-xs cursor-pointer"
                >
                  Add
                </button>
              </form>

              {deliverables.length > 0 && (
                <ul className="space-y-1.5 pt-1">
                  {deliverables.map((d) => (
                    <li
                      key={d.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-black/15 px-3 py-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            void setItemStatus(d, d.status === 'completed' ? 'active' : 'completed')
                          }
                          aria-label={`Toggle ${d.title}`}
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border cursor-pointer ${
                            d.status === 'completed'
                              ? 'border-[var(--nap-accent-bright)] bg-[var(--nap-accent-bright)] text-[var(--nap-accent-ink)]'
                              : 'border-white/25 hover:border-[var(--nap-accent-bright)]'
                          }`}
                        >
                          {d.status === 'completed' && <Check className="h-3 w-3 stroke-[3]" />}
                        </button>
                        <div className="min-w-0">
                          <span
                            className={`text-xs font-medium ${
                              d.status === 'completed'
                                ? 'line-through text-[var(--nap-text-muted)]'
                                : 'text-[var(--nap-text-main)]'
                            }`}
                          >
                            {d.title}
                          </span>
                          <span className="ml-2 text-[10px] text-[var(--nap-text-muted)]">
                            {d.kind}
                            {projectName(d.parentId) ? ` · ${projectName(d.parentId)}` : ''}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void removeItem(d.id)}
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
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="nap-card p-4">
              <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">Work time</div>
              <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-text-main)] tabular-nums">
                {formatMinutesCompact(totalMinutes)}
              </div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">{scopedLogs.length} sessions</div>
            </div>
            <div className="nap-card p-4">
              <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">Active projects</div>
              <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-text-main)] tabular-nums">
                {projects.filter((p) => p.status === 'active').length}
              </div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">{projects.length} total</div>
            </div>
            <div className="nap-card p-4">
              <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">Shipped</div>
              <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-accent-bright)] tabular-nums">
                {deliverables.filter((d) => d.status === 'completed').length}
              </div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">
                of {deliverables.length} deliverables
              </div>
            </div>
            <div className="nap-card p-4">
              <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">Projects completed</div>
              <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-text-main)] tabular-nums">
                {projects.filter((p) => p.status === 'completed').length}
              </div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">
                {projects.filter((p) => p.status === 'paused').length} paused
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <section className="nap-card p-5 space-y-2.5">
              <h3 className="nap-card-label">Focused Work Over Time</h3>
              <MetricAreaChart
                data={dailySeries}
                unit="min"
                emptyMessage="Log focused work sessions to track output rhythm."
                gradientId="nap-work-trend"
              />
            </section>
            <section className="nap-card p-5 space-y-2.5">
              <h3 className="nap-card-label">Time by Project</h3>
              <DistributionBarChart
                data={projectBreakdown.map((b) => ({ name: b.name, value: b.minutes }))}
                unit="min"
                emptyMessage="Associate work sessions with projects to see distribution."
              />
            </section>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <section className="nap-card p-5 space-y-3">
          <h3 className="nap-card-label">Work History</h3>
          {logs.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--nap-text-muted)]">
              No work sessions logged yet.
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
                        {projectName(l.itemId) ? ` · ${projectName(l.itemId)}` : ''}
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
                        aria-label="Delete work session"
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
          sectionLabel="Work"
          defaultCategory="Work"
          placeholder="Meeting notes, architecture thoughts, sprint reflections, decisions..."
        />
      )}
    </ModuleShell>
  );
}
