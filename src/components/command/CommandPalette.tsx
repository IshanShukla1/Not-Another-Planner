import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Activity,
  BarChart3,
  BookOpen,
  Briefcase,
  Calendar,
  Compass,
  FileText,
  GitFork,
  GraduationCap,
  Keyboard,
  Layers,
  LayoutGrid,
  ListTodo,
  Search,
  Sun,
  User,
} from 'lucide-react';
import { db } from '../../db/database';
import type { BuiltInSectionId, InsightsSubTab, NavTab } from '../../types/models';
import { ModalDialog } from '../ui/ModalDialog';

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigateTab: (tab: NavTab) => void;
  onOpenInsights: (subTab?: InsightsSubTab, builtInId?: BuiltInSectionId) => void;
  onOpenShortcuts: () => void;
}

interface SearchResultItem {
  id: string;
  group: 'Navigation' | 'Tasks' | 'Notes' | 'Goals' | 'Reading Room' | 'Insights Items' | 'Maps';
  title: string;
  subtitle?: string;
  icon: typeof Sun;
  onSelect: () => void;
}

const NAV_COMMANDS: Array<{
  id: string;
  title: string;
  subtitle: string;
  icon: typeof Sun;
  tab?: NavTab;
  insightsSub?: InsightsSubTab;
  builtIn?: BuiltInSectionId;
}> = [
  { id: 'nav_today', title: 'Go to Today', subtitle: 'Daily dashboard & quick logging', icon: Sun, tab: 'today' },
  { id: 'nav_week', title: 'Go to Week', subtitle: '7-day calendar & scheduling', icon: Calendar, tab: 'week' },
  { id: 'nav_year', title: 'Go to 2027 Goals', subtitle: 'Annual goals, Life Wheel & heatmap', icon: Compass, tab: 'year' },
  { id: 'nav_maps', title: 'Go to Maps', subtitle: 'Idea & project mind maps', icon: GitFork, tab: 'maps' },
  { id: 'nav_insights', title: 'Go to Insights Overview', subtitle: 'Trends, mood & activity summary', icon: BarChart3, insightsSub: 'overview' },
  { id: 'nav_reading', title: 'Open Reading Room', subtitle: 'Books, essays & research papers', icon: BookOpen, insightsSub: 'sections', builtIn: 'reading' },
  { id: 'nav_academics', title: 'Open Academics', subtitle: 'Subjects, topics & study sessions', icon: GraduationCap, insightsSub: 'sections', builtIn: 'academics' },
  { id: 'nav_work', title: 'Open Work', subtitle: 'Projects, deliverables & sessions', icon: Briefcase, insightsSub: 'sections', builtIn: 'work' },
  { id: 'nav_fitness', title: 'Open Fitness & Wellbeing', subtitle: 'Water, sleep, exercise & check-ins', icon: Activity, insightsSub: 'sections', builtIn: 'fitness' },
  { id: 'nav_learning', title: 'Open Learning & Skills', subtitle: 'Skills, stages & practice logs', icon: BookOpen, insightsSub: 'sections', builtIn: 'learning' },
  { id: 'nav_notes', title: 'Open Notes', subtitle: 'All personal & contextual notes', icon: FileText, insightsSub: 'notes' },
  { id: 'nav_custom', title: 'Open Custom Sections', subtitle: 'Manage or create custom trackers', icon: LayoutGrid, insightsSub: 'custom' },
  { id: 'nav_me', title: 'Go to Me / Settings', subtitle: 'Themes, fonts, targets & backups', icon: User, tab: 'me' },
];

export function CommandPalette({
  open,
  onOpenChange,
  onNavigateTab,
  onOpenInsights,
  onOpenShortcuts,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const data = useLiveQuery(async () => {
    if (!open) return null;
    const [tasks, notes, goals, readingItems, insightItems, maps] = await Promise.all([
      db.tasks.toArray(),
      db.notes.toArray(),
      db.annualGoals.toArray(),
      db.readingItems.toArray(),
      db.insightItems.toArray(),
      db.mindMaps.toArray(),
    ]);
    return { tasks, notes, goals, readingItems, insightItems, maps };
  }, [open]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [open]);

  const results = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResultItem[] = [];

    for (const cmd of NAV_COMMANDS) {
      if (
        !q ||
        cmd.title.toLowerCase().includes(q) ||
        cmd.subtitle.toLowerCase().includes(q)
      ) {
        list.push({
          id: cmd.id,
          group: 'Navigation',
          title: cmd.title,
          subtitle: cmd.subtitle,
          icon: cmd.icon,
          onSelect: () => {
            if (cmd.tab) onNavigateTab(cmd.tab);
            else onOpenInsights(cmd.insightsSub, cmd.builtIn);
            onOpenChange(false);
          },
        });
      }
    }

    if (!q || 'shortcuts keyboard help'.includes(q)) {
      list.push({
        id: 'act_shortcuts',
        group: 'Navigation',
        title: 'Keyboard Shortcuts',
        subtitle: 'View quick keys (?)',
        icon: Keyboard,
        onSelect: () => {
          onOpenChange(false);
          onOpenShortcuts();
        },
      });
    }

    if (data && q.length > 0) {
      for (const t of data.tasks) {
        if (
          t.title.toLowerCase().includes(q) ||
          (t.description ?? '').toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
        ) {
          list.push({
            id: `tsk_${t.id}`,
            group: 'Tasks',
            title: t.title,
            subtitle: `${t.completed ? 'Completed · ' : ''}${t.date ?? 'Unscheduled'} · ${t.category}`,
            icon: ListTodo,
            onSelect: () => {
              onNavigateTab('today');
              onOpenChange(false);
            },
          });
        }
      }

      for (const n of data.notes) {
        if (
          !n.archived &&
          (n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q))
        ) {
          list.push({
            id: `note_${n.id}`,
            group: 'Notes',
            title: n.title || 'Untitled note',
            subtitle: n.category,
            icon: FileText,
            onSelect: () => {
              onOpenInsights('notes');
              onOpenChange(false);
            },
          });
        }
      }

      for (const g of data.goals) {
        if (
          g.title.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q) ||
          g.milestones.some((m) => m.title.toLowerCase().includes(q))
        ) {
          list.push({
            id: `goal_${g.id}`,
            group: 'Goals',
            title: g.title,
            subtitle: `${g.year} · ${g.category} · ${g.progress}%`,
            icon: Compass,
            onSelect: () => {
              onNavigateTab('year');
              onOpenChange(false);
            },
          });
        }
      }

      for (const r of data.readingItems) {
        if (
          r.title.toLowerCase().includes(q) ||
          (r.authorOrSource ?? '').toLowerCase().includes(q) ||
          (r.topic ?? '').toLowerCase().includes(q)
        ) {
          list.push({
            id: `ri_${r.id}`,
            group: 'Reading Room',
            title: r.title,
            subtitle: [r.authorOrSource, r.status].filter(Boolean).join(' · '),
            icon: BookOpen,
            onSelect: () => {
              onOpenInsights('sections', 'reading');
              onOpenChange(false);
            },
          });
        }
      }

      for (const item of data.insightItems) {
        if (item.title.toLowerCase().includes(q) || (item.stage ?? '').toLowerCase().includes(q)) {
          const builtIn = ['academics', 'work', 'learning'].includes(item.sectionId)
            ? (item.sectionId as BuiltInSectionId)
            : undefined;
          list.push({
            id: `ii_${item.id}`,
            group: 'Insights Items',
            title: item.title,
            subtitle: `${item.sectionId} · ${item.kind}`,
            icon: Layers,
            onSelect: () => {
              if (builtIn) onOpenInsights('sections', builtIn);
              else onOpenInsights('custom');
              onOpenChange(false);
            },
          });
        }
      }

      for (const m of data.maps) {
        if (m.title.toLowerCase().includes(q)) {
          list.push({
            id: `map_${m.id}`,
            group: 'Maps',
            title: m.title,
            subtitle: m.subtitle || 'Mind map',
            icon: GitFork,
            onSelect: () => {
              onNavigateTab('maps');
              onOpenChange(false);
            },
          });
        }
      }
    }

    return list.slice(0, 28);
  }, [query, data, onNavigateTab, onOpenInsights, onOpenChange, onOpenShortcuts]);

  const safeIndex = Math.min(selectedIndex, Math.max(0, results.length - 1));

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter' && results[safeIndex]) {
      e.preventDefault();
      results[safeIndex].onSelect();
    }
  };

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Quick Find"
      description="Search tasks, notes, goals, reading room, insights items, or jump to any view."
      maxWidthClass="max-w-lg"
      hideHeader
    >
      <div className="space-y-3" onKeyDown={onKeyDown}>
        <div className="flex items-center gap-2.5 border-b border-white/10 pb-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--nap-accent-bright)]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search anything or jump to a section..."
            aria-label="Quick Find search"
            className="w-full bg-transparent text-sm text-[var(--nap-text-main)] placeholder:text-[var(--nap-text-muted)] focus:outline-none"
          />
          <kbd className="rounded-md border border-white/12 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-[var(--nap-text-muted)] shrink-0">
            ESC
          </kbd>
        </div>

        <ul
          role="listbox"
          aria-label="Search results"
          className="max-h-[340px] space-y-1 overflow-y-auto pr-0.5"
        >
          {results.length === 0 ? (
            <li className="py-10 text-center text-xs text-[var(--nap-text-muted)]">
              No matching records found for &ldquo;{query}&rdquo;.
            </li>
          ) : (
            results.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === safeIndex;
              return (
                <li key={item.id} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={item.onSelect}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--nap-accent)]/18 text-[var(--nap-text-main)] ring-1 ring-[var(--nap-accent-bright)]/35'
                        : 'text-[var(--nap-text-secondary)] hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-[var(--nap-accent-bright)]">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-[var(--nap-text-main)] truncate">
                        {item.title}
                      </div>
                      {item.subtitle && (
                        <div className="text-[11px] text-[var(--nap-text-muted)] truncate">
                          {item.subtitle}
                        </div>
                      )}
                    </div>
                    <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] font-medium text-[var(--nap-text-muted)] shrink-0">
                      {item.group}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-white/[0.08] pt-2.5 text-[11px] text-[var(--nap-text-muted)]">
          <span>↑↓ Navigate · Enter Open</span>
          <span>Local-first search across all records</span>
        </div>
      </div>
    </ModalDialog>
  );
}
