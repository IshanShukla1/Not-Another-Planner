import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Clock, GraduationCap, Plus, Trash2 } from 'lucide-react';
import { db, createId } from '../../../db/database';
import { getTodayKey } from '../../../lib/dates';
import {
  buildItemDurationBreakdown,
  filterByRange,
  formatMinutesCompact,
  formatShortDateLabel,
  type InsightsRange,
} from '../../../lib/insightsAnalytics';
import type { InsightItem, InsightItemKind, InsightItemStatus, ModuleTabId } from '../../../types/models';
import { useToast } from '../../../components/ui/ToastProvider';
import { ModuleShell } from '../shared/ModuleShell';
import { SectionNotesPanel } from '../shared/SectionNotesPanel';
import { DistributionBarChart, MetricAreaChart } from '../shared/TrendCharts';
import { ArtAcademics } from '../../../components/art/Illustrations';

interface AcademicsModuleProps {
  enabled: boolean;
  onToggleEnabled: () => void;
  onBack?: () => void;
}

const SECTION_ID = 'academics';

export function AcademicsModule({ enabled, onToggleEnabled, onBack }: AcademicsModuleProps) {
  const [tab, setTab] = useState<ModuleTabId>('workspace');
  const [range, setRange] = useState<InsightsRange>('30d');
  const [itemTitle, setItemTitle] = useState('');
  const [itemKind, setItemKind] = useState<InsightItemKind>('subject');
  const [itemParentId, setItemParentId] = useState('');
  const [itemRef, setItemRef] = useState('');

  // Quick study session log state
  const [sessionSubjectId, setSessionSubjectId] = useState('');
  const [sessionTopic, setSessionTopic] = useState('');
  const [sessionMinutes, setSessionMinutes] = useState('45');
  const [sessionDate, setSessionDate] = useState(() => getTodayKey());
  const [sessionNote, setSessionNote] = useState('');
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

  const subjects = useMemo(() => items.filter((i) => i.kind === 'subject'), [items]);
  const topics = useMemo(
    () => items.filter((i) => i.kind === 'topic' || i.kind === 'assignment'),
    [items]
  );
  const resources = useMemo(() => items.filter((i) => i.kind === 'resource'), [items]);

  const scopedLogs = useMemo(() => filterByRange(logs, range, todayKey), [logs, range, todayKey]);
  const totalMinutes = useMemo(
    () => scopedLogs.reduce((acc, l) => acc + (l.durationMinutes ?? 0), 0),
    [scopedLogs]
  );
  const subjectBreakdown = useMemo(
    () => buildItemDurationBreakdown(scopedLogs, items, 'subject'),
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

  const addItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = itemTitle.trim();
    if (!clean) return;
    const nowIso = new Date().toISOString();
    await db.insightItems.add({
      id: createId('acad'),
      sectionId: SECTION_ID,
      kind: itemKind,
      title: clean,
      parentId: itemKind !== 'subject' && itemParentId ? itemParentId : undefined,
      status: itemKind === 'subject' ? 'active' : 'planned',
      urlOrRef: itemRef.trim() || undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    setItemTitle('');
    setItemRef('');
    pushToast({ text: `Added ${itemKind} "${clean}".`, variant: 'success' });
  };

  const logSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const minutes = Math.max(0, Number(sessionMinutes) || 0);
    const subj = subjects.find((s) => s.id === sessionSubjectId);
    const title = sessionTopic.trim() || subj?.title || 'Study session';
    await db.activityLogs.add({
      id: createId('log'),
      sectionId: SECTION_ID,
      itemId: sessionSubjectId || undefined,
      date: sessionDate || todayKey,
      kind: 'session',
      title,
      durationMinutes: minutes || undefined,
      note: sessionNote.trim() || undefined,
      createdAt: new Date().toISOString(),
    });
    setSessionTopic('');
    setSessionNote('');
    pushToast({ text: `Logged "${title}"${minutes ? ` (${minutes}m)` : ''}.`, variant: 'success' });
  };

  const setItemStatus = async (item: InsightItem, status: InsightItemStatus) => {
    await db.insightItems.update(item.id, { status, updatedAt: new Date().toISOString() });
  };

  const removeItem = async (id: string) => {
    await db.insightItems.delete(id);
    pushToast({ text: 'Removed item.', variant: 'default' });
  };

  const deleteLog = async (id: string) => {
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

  const subjectName = (id?: string) => subjects.find((s) => s.id === id)?.title;

  return (
    <ModuleShell
      title="Academics"
      subtitle="Personal study workspace for subjects, topics, assignments, resources, and study history."
      icon={GraduationCap}
      workspaceLabel="Study Space"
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
          {/* Left: Log Study Session + Add Subject/Topic/Resource */}
          <div className="lg:col-span-5 space-y-3">
            <form onSubmit={logSession} className="nap-card p-5 space-y-3">
              <div className="nap-card-label">
                <Clock className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />
                Log Study Session
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={sessionSubjectId}
                  onChange={(e) => setSessionSubjectId(e.target.value)}
                  className="nap-pill-input rounded-xl px-3 py-2 text-xs bg-[var(--nap-bg-deep)]"
                >
                  <option value="">General study</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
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
              <div className="grid grid-cols-3 gap-2.5">
                <input
                  value={sessionTopic}
                  onChange={(e) => setSessionTopic(e.target.value)}
                  placeholder="Topic covered..."
                  className="nap-pill-input col-span-2 rounded-xl px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={sessionMinutes}
                  onChange={(e) => setSessionMinutes(e.target.value)}
                  placeholder="min"
                  aria-label="Duration in minutes"
                  className="nap-pill-input rounded-xl px-3 py-2 text-xs tabular-nums"
                />
              </div>
              <input
                value={sessionNote}
                onChange={(e) => setSessionNote(e.target.value)}
                placeholder="Key takeaway or next step (optional)..."
                className="nap-pill-input w-full rounded-xl px-3 py-2 text-xs"
              />
              <button type="submit" className="nap-glow-btn w-full rounded-xl py-2 text-xs cursor-pointer">
                Record Study Session
              </button>
            </form>

            <form onSubmit={addItem} className="nap-card p-5 space-y-3">
              <div className="nap-card-label">
                <Plus className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />
                Add to Academics
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={itemKind}
                  onChange={(e) => setItemKind(e.target.value as InsightItemKind)}
                  className="nap-pill-input rounded-xl px-3 py-2 text-xs bg-[var(--nap-bg-deep)]"
                >
                  <option value="subject">Subject</option>
                  <option value="topic">Active topic</option>
                  <option value="assignment">Assignment</option>
                  <option value="resource">Learning resource</option>
                </select>
                {itemKind !== 'subject' && (
                  <select
                    value={itemParentId}
                    onChange={(e) => setItemParentId(e.target.value)}
                    className="nap-pill-input rounded-xl px-3 py-2 text-xs bg-[var(--nap-bg-deep)]"
                  >
                    <option value="">No subject</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <input
                value={itemTitle}
                onChange={(e) => setItemTitle(e.target.value)}
                placeholder={
                  itemKind === 'subject'
                    ? 'e.g. Physics, Linear Algebra...'
                    : itemKind === 'resource'
                      ? 'Textbook, lecture series, link title...'
                      : 'Topic or assignment title...'
                }
                className="nap-pill-input w-full rounded-xl px-3 py-2 text-xs"
              />
              {itemKind === 'resource' && (
                <input
                  value={itemRef}
                  onChange={(e) => setItemRef(e.target.value)}
                  placeholder="Reference / URL / chapter (optional)"
                  className="nap-pill-input w-full rounded-xl px-3 py-2 text-xs"
                />
              )}
              <button
                type="submit"
                className="w-full rounded-xl border border-[var(--nap-accent)]/35 bg-[var(--nap-accent)]/12 py-2 text-xs font-semibold text-[var(--nap-accent-bright)] hover:bg-[var(--nap-accent)]/20 cursor-pointer"
              >
                Add {itemKind}
              </button>
            </form>
          </div>

          {/* Right: Subjects, Active Topics/Assignments & Resources */}
          <div className="lg:col-span-7 space-y-3">
            <section className="nap-card p-5 space-y-3">
              <h3 className="nap-card-label">Subjects ({subjects.length})</h3>
              {subjects.length === 0 ? (
                <div className="flex items-center gap-4 py-1">
                  <ArtAcademics className="w-24 h-16 shrink-0 opacity-90" />
                  <p className="text-xs text-[var(--nap-text-muted)]">
                    No subjects yet — add your first subject to organize topics and study sessions.
                  </p>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {subjects.map((s) => (
                    <div
                      key={s.id}
                      className="inline-flex items-center gap-2 rounded-full border border-[var(--nap-accent)]/30 bg-[var(--nap-accent)]/10 px-3.5 py-1.5 text-xs font-semibold text-[var(--nap-text-main)]"
                    >
                      <span>{s.title}</span>
                      <button
                        type="button"
                        onClick={() => void removeItem(s.id)}
                        aria-label={`Remove ${s.title}`}
                        className="text-[var(--nap-text-muted)] hover:text-[#EAB4BF] cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="nap-card p-5 space-y-3">
              <h3 className="nap-card-label">Topics & Assignments ({topics.length})</h3>
              {topics.length === 0 ? (
                <p className="text-xs text-[var(--nap-text-muted)]">
                  Track what you are studying, what remains, and what you have completed.
                </p>
              ) : (
                <ul className="space-y-2">
                  {topics.map((t) => (
                    <li
                      key={t.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-black/20 px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            void setItemStatus(t, t.status === 'completed' ? 'active' : 'completed')
                          }
                          aria-label={`Toggle ${t.title}`}
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border cursor-pointer transition-colors ${
                            t.status === 'completed'
                              ? 'border-[var(--nap-accent-bright)] bg-[var(--nap-accent-bright)] text-[var(--nap-accent-ink)]'
                              : 'border-white/25 hover:border-[var(--nap-accent-bright)]'
                          }`}
                        >
                          {t.status === 'completed' && <Check className="h-3 w-3 stroke-[3]" />}
                        </button>
                        <div className="min-w-0">
                          <div
                            className={`text-xs font-semibold truncate ${
                              t.status === 'completed'
                                ? 'line-through text-[var(--nap-text-muted)]'
                                : 'text-[var(--nap-text-main)]'
                            }`}
                          >
                            {t.title}
                          </div>
                          <div className="text-[10px] text-[var(--nap-text-muted)]">
                            {t.kind === 'assignment' ? 'Assignment' : 'Topic'}
                            {subjectName(t.parentId) ? ` · ${subjectName(t.parentId)}` : ''}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <select
                          value={t.status}
                          onChange={(e) => void setItemStatus(t, e.target.value as InsightItemStatus)}
                          className="nap-pill-input rounded-lg px-2 py-1 text-[10px] bg-[var(--nap-bg-deep)]"
                        >
                          <option value="planned">Planned</option>
                          <option value="active">Studying</option>
                          <option value="completed">Covered</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => void removeItem(t.id)}
                          aria-label={`Delete ${t.title}`}
                          className="p-1 text-[var(--nap-text-muted)] hover:text-[#EAB4BF] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {resources.length > 0 && (
              <section className="nap-card p-5 space-y-2.5">
                <h3 className="nap-card-label">Learning Resources ({resources.length})</h3>
                <ul className="space-y-1.5">
                  {resources.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-2 text-xs py-1">
                      <div className="min-w-0">
                        <div className="font-medium text-[var(--nap-text-main)] truncate">{r.title}</div>
                        <div className="text-[11px] text-[var(--nap-text-muted)] truncate">
                          {[subjectName(r.parentId), r.urlOrRef].filter(Boolean).join(' · ')}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void removeItem(r.id)}
                        className="text-[var(--nap-text-muted)] hover:text-[#EAB4BF] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      )}

      {tab === 'overview' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="nap-card p-4">
              <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">Study time</div>
              <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-text-main)] tabular-nums">
                {formatMinutesCompact(totalMinutes)}
              </div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">
                {scopedLogs.length} session{scopedLogs.length === 1 ? '' : 's'}
              </div>
            </div>
            <div className="nap-card p-4">
              <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">Subjects</div>
              <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-text-main)] tabular-nums">
                {subjects.length}
              </div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">{resources.length} resources</div>
            </div>
            <div className="nap-card p-4">
              <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">Topics covered</div>
              <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-accent-bright)] tabular-nums">
                {topics.filter((t) => t.status === 'completed').length}
              </div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">
                of {topics.length} tracked
              </div>
            </div>
            <div className="nap-card p-4">
              <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">Active now</div>
              <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-text-main)] tabular-nums">
                {topics.filter((t) => t.status === 'active').length}
              </div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">
                {topics.filter((t) => t.status === 'planned').length} queued next
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <section className="nap-card p-5 space-y-2.5">
              <h3 className="nap-card-label">Study Activity Over Time</h3>
              <MetricAreaChart
                data={dailySeries}
                unit="min"
                emptyMessage="Record a study session to see your study timeline."
                gradientId="nap-acad-trend"
              />
            </section>
            <section className="nap-card p-5 space-y-2.5">
              <h3 className="nap-card-label">Time by Subject</h3>
              <DistributionBarChart
                data={subjectBreakdown.map((b) => ({ name: b.name, value: b.minutes }))}
                unit="min"
                emptyMessage="Log study sessions linked to subjects to compare time spent."
              />
            </section>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <section className="nap-card p-5 space-y-3">
          <h3 className="nap-card-label">Study Session History</h3>
          {logs.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--nap-text-muted)]">
              No study sessions recorded yet.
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
                        {subjectName(l.itemId) ? ` · ${subjectName(l.itemId)}` : ''}
                        {l.note ? ` · ${l.note}` : ''}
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
                        onClick={() => void deleteLog(l.id)}
                        className="text-[var(--nap-text-muted)] hover:text-[#EAB4BF] cursor-pointer"
                        aria-label="Delete study session"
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
          sectionLabel="Academics"
          defaultCategory="Intentions"
          placeholder="Summaries, formulas, exam reflections, questions to review..."
        />
      )}
    </ModuleShell>
  );
}
