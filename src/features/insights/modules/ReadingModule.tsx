import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { BookOpen } from 'lucide-react';
import { db } from '../../../db/database';
import {
  filterByRange,
  formatShortDateLabel,
  type InsightsRange,
} from '../../../lib/insightsAnalytics';
import { getTodayKey } from '../../../lib/dates';
import type { ModuleTabId } from '../../../types/models';
import { ReadingRoom } from '../../notes/ReadingRoom';
import { ModuleShell } from '../shared/ModuleShell';
import { SectionNotesPanel } from '../shared/SectionNotesPanel';
import { MetricAreaChart } from '../shared/TrendCharts';

interface ReadingModuleProps {
  enabled: boolean;
  onToggleEnabled: () => void;
  onBack?: () => void;
  initialTab?: ModuleTabId;
}

export function ReadingModule({
  enabled,
  onToggleEnabled,
  onBack,
  initialTab = 'workspace',
}: ReadingModuleProps) {
  const [tab, setTab] = useState<ModuleTabId>(initialTab);
  const [range, setRange] = useState<InsightsRange>('30d');
  const todayKey = getTodayKey();

  const readingItems = useLiveQuery(() => db.readingItems.toArray(), []) ?? [];
  const readingLogs = useLiveQuery(() => db.readingLogs.toArray(), []) ?? [];

  const stats = useMemo(() => {
    const books = readingItems.filter((i) => i.collection === 'books');
    const essays = readingItems.filter((i) => i.collection === 'essays');
    const papers = readingItems.filter((i) => i.collection === 'papers');
    const scopedLogs = filterByRange(readingLogs, range, todayKey).filter((r) => r.pages > 0);
    const totalPages = scopedLogs.reduce((acc, r) => acc + r.pages, 0);
    return {
      booksCount: books.length,
      readingNow: readingItems.filter((i) => i.status === 'reading').length,
      completedCount: readingItems.filter((i) => i.status === 'completed').length,
      plannedCount: readingItems.filter((i) => i.status === 'planned').length,
      essaysCount: essays.length,
      papersCount: papers.length,
      totalPages,
      loggedDays: scopedLogs.length,
      series: scopedLogs.map((r) => ({
        date: r.date,
        label: formatShortDateLabel(r.date),
        value: r.pages,
      })),
    };
  }, [readingItems, readingLogs, range, todayKey]);

  const sortedHistory = useMemo(
    () => [...readingLogs].filter((r) => r.pages > 0).sort((a, b) => b.date.localeCompare(a.date)),
    [readingLogs]
  );

  return (
    <ModuleShell
      title="Reading Room"
      subtitle="Books, essays, research papers, daily reading logs, and reflections."
      icon={BookOpen}
      workspaceLabel="Library"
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
      {tab === 'workspace' && <ReadingRoom />}

      {tab === 'overview' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="nap-card p-4">
              <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">In progress</div>
              <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-text-main)] tabular-nums">
                {stats.readingNow}
              </div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">Currently reading</div>
            </div>
            <div className="nap-card p-4">
              <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">Completed</div>
              <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-accent-bright)] tabular-nums">
                {stats.completedCount}
              </div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">{stats.plannedCount} queued next</div>
            </div>
            <div className="nap-card p-4">
              <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">Collections</div>
              <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-text-main)] tabular-nums">
                {stats.booksCount + stats.essaysCount + stats.papersCount}
              </div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">
                {stats.booksCount} books · {stats.essaysCount} essays · {stats.papersCount} papers
              </div>
            </div>
            <div className="nap-card p-4">
              <div className="text-[11px] uppercase tracking-wider text-[var(--nap-text-muted)]">Pages logged</div>
              <div className="mt-1 font-display text-3xl font-bold text-[var(--nap-text-main)] tabular-nums">
                {stats.totalPages}
              </div>
              <div className="text-[11px] text-[var(--nap-text-secondary)]">
                {stats.loggedDays} day{stats.loggedDays === 1 ? '' : 's'} recorded
              </div>
            </div>
          </div>

          <section className="nap-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="nap-card-label">Daily Reading Pages</h3>
              <span className="text-[11px] text-[var(--nap-text-muted)]">Synced from Today → Reading</span>
            </div>
            <MetricAreaChart
              data={stats.series}
              unit="pages"
              emptyMessage="Log pages on Today → Reading to see your reading history here."
              gradientId="nap-reading-grad"
            />
          </section>
        </div>
      )}

      {tab === 'history' && (
        <section className="nap-card p-5 space-y-3">
          <h3 className="nap-card-label">Reading Log History</h3>
          {sortedHistory.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--nap-text-muted)]">
              No daily reading logs yet. Pages logged on Today appear here automatically.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.07]">
              {sortedHistory.map((r) => (
                <div key={r.date} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--nap-text-main)] truncate">
                      {r.bookTitle || 'Reading session'}
                    </div>
                    <div className="text-[11px] text-[var(--nap-text-muted)] tabular-nums">{r.date}</div>
                  </div>
                  <div className="font-display text-lg font-bold text-[var(--nap-accent-bright)] tabular-nums shrink-0">
                    {r.pages} <span className="font-sans text-[11px] font-medium text-[var(--nap-text-secondary)]">pages</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'notes' && (
        <SectionNotesPanel
          sectionId="reading"
          sectionLabel="Reading Room"
          defaultCategory="Reading"
          placeholder="Book takeaways, quotes, essay ideas, or reflections..."
        />
      )}
    </ModuleShell>
  );
}
