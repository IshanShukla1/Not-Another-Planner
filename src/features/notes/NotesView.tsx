import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Archive,
  ArrowUpRight,
  Check,
  FileText,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { db, createId } from '../../db/database';
import { getTodayKey } from '../../lib/dates';
import { resolveSectionLabel } from '../../lib/insightsAnalytics';
import type { NoteItem } from '../../types/models';
import { useToast } from '../../components/ui/ToastProvider';
import { ArtNotes } from '../../components/art/Illustrations';
import { ReadingRoom } from './ReadingRoom';

const NOTE_CATEGORIES = ['All', 'Intentions', 'Reading', 'Routines', 'Travel', 'Work', 'Captured'];

interface NotesViewProps {
  embeddedInInsights?: boolean;
}

export function NotesView({ embeddedInInsights = false }: NotesViewProps = {}) {
  const [mode, setMode] = useState<'notes' | 'reading'>('notes');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [showArchived, setShowArchived] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [quickCapture, setQuickCapture] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saved'>('idle');
  const { pushToast } = useToast();

  const notes = useLiveQuery(() => db.notes.toArray(), []) ?? [];
  const customSections = useLiveQuery(() => db.customSections.toArray(), []) ?? [];

  // UX-15: Map internal section IDs (e.g. csec_abc123) to human-readable labels
  const resolveSectionName = (sectionId?: string): string | null =>
    resolveSectionLabel(sectionId, customSections);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes
      .filter((n) => (showArchived ? n.archived : !n.archived))
      .filter((n) => category === 'All' || n.category === category)
      .filter(
        (n) =>
          !q ||
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.category.toLowerCase().includes(q)
      )
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  }, [notes, search, category, showArchived]);

  const selectedNote: NoteItem | undefined =
    filtered.find((n) => n.id === selectedId) ?? filtered[0];

  const createNote = async (title = 'Untitled note', content = '', cat = 'Captured') => {
    const nowIso = new Date().toISOString();
    const id = createId('note');
    await db.notes.add({
      id,
      title,
      content,
      category: cat,
      pinned: false,
      archived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    setShowArchived(false);
    setCategory('All');
    setSelectedId(id);
  };

  const handleQuickCapture = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = quickCapture
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    const nowIso = new Date().toISOString();
    let lastId = '';
    for (const line of lines) {
      lastId = createId('note');
      await db.notes.add({
        id: lastId,
        title: line.slice(0, 64),
        content: line,
        category: 'Captured',
        pinned: false,
        archived: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }
    setQuickCapture('');
    setSelectedId(lastId);
    pushToast({ text: `Saved ${lines.length} captured note${lines.length > 1 ? 's' : ''}.`, variant: 'success' });
  };

  const updateNote = async (id: string, patch: Partial<NoteItem>) => {
    await db.notes.update(id, { ...patch, updatedAt: new Date().toISOString() });
    setSaveState('saved');
    window.setTimeout(() => setSaveState('idle'), 1100);
  };

  const convertToTask = async (note: NoteItem) => {
    await db.tasks.add({
      id: createId('tsk'),
      title: note.title.trim() || 'Task from note',
      description: note.content.slice(0, 120),
      bucket: 'plan',
      date: getTodayKey(),
      priority: 'medium',
      category: note.category,
      completed: false,
      sortOrder: Date.now() % 10000,
      createdAt: new Date().toISOString(),
    });
    pushToast({ text: `Converted "${note.title}" to Today's Plan task.`, variant: 'success' });
  };

  const deleteNote = async (id: string) => {
    const snapshot = await db.notes.get(id);
    await db.notes.delete(id);
    if (selectedId === id) setSelectedId(null);
    if (snapshot) {
      pushToast({
        text: `Deleted note "${snapshot.title || 'Untitled'}".`,
        variant: 'undo',
        onUndo: async () => {
          await db.notes.put(snapshot);
          setSelectedId(snapshot.id);
        },
      });
    }
  };

  return (
    <div className="space-y-3">
      {/* Mode switcher: Notes | Reading Room (hidden when embedded in INSIGHTS) */}
      {!embeddedInInsights && (
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex rounded-full border border-white/12 bg-black/30 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode('notes')}
            className={`rounded-full px-4 py-1 font-semibold cursor-pointer transition-all ${
              mode === 'notes' ? 'nap-nav-active' : 'text-[var(--nap-text-secondary)] hover:text-white'
            }`}
          >
            Notes
          </button>
          <button
            type="button"
            onClick={() => setMode('reading')}
            className={`rounded-full px-4 py-1 font-semibold cursor-pointer transition-all ${
              mode === 'reading' ? 'nap-nav-active' : 'text-[var(--nap-text-secondary)] hover:text-white'
            }`}
          >
            Reading Room
          </button>
        </div>
      </div>
      )}

      {mode === 'reading' ? (
        <ReadingRoom />
      ) : (
        <>
      {/* Quick Capture Bar */}
      <section className="nap-card p-4">
        <form onSubmit={handleQuickCapture} className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
          <div className="nap-card-label shrink-0">
            <span className="nap-icon-badge">
              <FileText className="h-3 w-3" />
            </span>
            Quick Note
          </div>
          <textarea
            rows={1}
            value={quickCapture}
            onChange={(e) => setQuickCapture(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleQuickCapture(e);
              }
            }}
            placeholder="Capture a thought (Shift+Enter for multiple lines)..."
            className="nap-pill-input flex-1 resize-none rounded-xl px-3 py-2 text-xs sm:text-sm"
          />
          <button type="submit" className="nap-glow-btn rounded-xl px-4 py-2 text-xs shrink-0 cursor-pointer">
            Save Thought
          </button>
        </form>
      </section>

      {/* Master / Detail Notes Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-[520px]">
        {/* Left List */}
        <section className="lg:col-span-4 nap-card p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--nap-text-muted)]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes..."
                className="nap-pill-input w-full rounded-xl pl-8 pr-3 py-1.5 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => void createNote()}
              className="nap-glow-btn flex h-8 w-8 items-center justify-center rounded-xl shrink-0 cursor-pointer"
              aria-label="Create new note"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {NOTE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold cursor-pointer transition-colors ${
                  category === cat
                    ? 'bg-[var(--nap-accent-soft)] text-[var(--nap-bg-canvas)]'
                    : 'bg-white/[0.04] text-[var(--nap-text-secondary)] hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              className={`ml-auto inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                showArchived ? 'bg-[#EAB4BF]/25 text-[#EAB4BF]' : 'text-[var(--nap-text-muted)] hover:text-white'
              }`}
            >
              <Archive className="h-3 w-3" />
              {showArchived ? 'Archived' : 'Archive'}
            </button>
          </div>

          {/* UX-15: Unified removable filter chips (Memos pattern) */}
          {(search.trim() || category !== 'All' || showArchived) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {search.trim() && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--nap-accent-bright)]/35 bg-[var(--nap-accent)]/12 px-2.5 py-0.5 text-[11px] font-medium text-[var(--nap-accent-bright)] cursor-pointer"
                >
                  Search: &ldquo;{search.trim()}&rdquo;
                  <X className="h-3 w-3" />
                </button>
              )}
              {category !== 'All' && (
                <button
                  type="button"
                  onClick={() => setCategory('All')}
                  className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[11px] text-[var(--nap-text-main)] cursor-pointer"
                >
                  {category}
                  <X className="h-3 w-3" />
                </button>
              )}
              {showArchived && (
                <button
                  type="button"
                  onClick={() => setShowArchived(false)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#EAB4BF]/35 bg-[#EAB4BF]/15 px-2.5 py-0.5 text-[11px] text-[#EAB4BF] cursor-pointer"
                >
                  Archived
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          )}

          <ul className="flex-1 space-y-1.5 overflow-y-auto pr-0.5">
            {filtered.length === 0 ? (
              <li className="py-8 flex flex-col items-center text-center gap-2">
                <ArtNotes className="w-24 h-16 opacity-85" />
                <div className="text-xs font-medium text-[var(--nap-text-secondary)]">
                  {notes.length === 0 ? 'No notes yet' : 'No notes match your filter.'}
                </div>
                {notes.length === 0 && (
                  <div className="text-[11px] text-[var(--nap-text-muted)]">Capture your first thought above.</div>
                )}
              </li>
            ) : (
              filtered.map((n) => {
                const active = selectedNote?.id === n.id;
                const readableSection = resolveSectionName(n.sectionId);
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(n.id)}
                      className={`w-full rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[var(--nap-accent-bright)]/55 bg-[var(--nap-accent)]/12'
                          : 'border-white/[0.07] bg-black/20 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--nap-text-main)] truncate">
                          {n.title || 'Untitled note'}
                        </span>
                        {n.pinned && <Pin className="h-3 w-3 text-[var(--nap-accent-bright)] shrink-0 fill-[var(--nap-accent-bright)]" />}
                      </div>
                      <p className="mt-1 text-[11px] text-[var(--nap-text-secondary)] line-clamp-2">
                        {n.content || 'Empty note...'}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between gap-1 text-[11px] text-[var(--nap-text-muted)]">
                        <span className="truncate">
                          {n.category}
                          {readableSection ? ` · ${readableSection}` : ''}
                        </span>
                        <span className="shrink-0 tabular-nums">{n.updatedAt.slice(0, 10)}</span>
                      </div>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </section>

        {/* Right Editor */}
        <section className="lg:col-span-8 nap-card p-5 flex flex-col">
          {selectedNote ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
                <div className="flex items-center gap-2">
                  <select
                    value={selectedNote.category}
                    onChange={(e) => void updateNote(selectedNote.id, { category: e.target.value })}
                    className="nap-pill-input rounded-full px-3 py-1 text-xs bg-[var(--nap-bg-canvas)]"
                  >
                    {NOTE_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  {saveState === 'saved' && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-[var(--nap-accent-bright)]">
                      <Check className="h-3 w-3" /> Saved
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void convertToTask(selectedNote)}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--nap-accent)]/30 bg-[var(--nap-accent)]/10 px-3 py-1 text-xs font-medium text-[var(--nap-accent-bright)] hover:bg-[var(--nap-accent)]/20 cursor-pointer"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    To Task
                  </button>
                  <button
                    type="button"
                    onClick={() => void updateNote(selectedNote.id, { pinned: !selectedNote.pinned })}
                    className={`rounded-full border p-1.5 cursor-pointer ${
                      selectedNote.pinned
                        ? 'border-[var(--nap-accent-bright)] bg-[var(--nap-accent)]/20 text-[var(--nap-accent-bright)]'
                        : 'border-white/10 text-[var(--nap-text-secondary)] hover:text-white'
                    }`}
                    title={selectedNote.pinned ? 'Unpin' : 'Pin'}
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void updateNote(selectedNote.id, { archived: !selectedNote.archived })}
                    className="rounded-full border border-white/10 p-1.5 text-[var(--nap-text-secondary)] hover:text-white cursor-pointer"
                    title={selectedNote.archived ? 'Restore' : 'Archive'}
                  >
                    <Archive className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteNote(selectedNote.id)}
                    className="rounded-full border border-white/10 p-1.5 text-[var(--nap-text-secondary)] hover:text-[#EAB4BF] cursor-pointer"
                    title="Delete note"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <input
                value={selectedNote.title}
                onChange={(e) => void updateNote(selectedNote.id, { title: e.target.value })}
                placeholder="Note title..."
                className="mt-4 bg-transparent font-display text-3xl font-bold text-[var(--nap-text-main)] placeholder:text-[var(--nap-text-muted)] focus:outline-none"
              />
              <textarea
                value={selectedNote.content}
                onChange={(e) => void updateNote(selectedNote.id, { content: e.target.value })}
                placeholder="Write freely — autosaved to local IndexedDB..."
                className="mt-3 flex-1 min-h-[320px] resize-none bg-transparent text-sm leading-relaxed text-[var(--nap-text-main)] placeholder:text-[var(--nap-text-muted)] focus:outline-none"
              />
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center text-center gap-3 py-16">
              <FileText className="h-10 w-10 text-[var(--nap-accent)]/45" />
              <p className="text-sm text-[var(--nap-text-secondary)]">Select a note or create a fresh one.</p>
              <button
                type="button"
                onClick={() => void createNote()}
                className="nap-glow-btn rounded-full px-4 py-2 text-xs cursor-pointer"
              >
                New Note
              </button>
            </div>
          )}
        </section>
      </div>
        </>
      )}
    </div>
  );
}
