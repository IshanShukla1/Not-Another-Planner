import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowUpRight, Check, FileText, Pin, Plus, Trash2 } from 'lucide-react';
import { db, createId } from '../../../db/database';
import { getTodayKey } from '../../../lib/dates';
import type { NoteItem } from '../../../types/models';
import { useToast } from '../../../components/ui/ToastProvider';

interface SectionNotesPanelProps {
  sectionId: string;
  sectionLabel: string;
  defaultCategory?: string;
  placeholder?: string;
}

/**
 * Contextual notes panel backed directly by the unified `db.notes` table.
 * Notes created here carry `sectionId` and appear both here and in INSIGHTS → Notes.
 */
export function SectionNotesPanel({
  sectionId,
  sectionLabel,
  defaultCategory = 'Captured',
  placeholder,
}: SectionNotesPanelProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saved'>('idle');
  const { pushToast } = useToast();

  const notes = useLiveQuery(
    () => db.notes.where('sectionId').equals(sectionId).toArray(),
    [sectionId]
  ) ?? [];

  const visible = useMemo(
    () =>
      notes
        .filter((n) => !n.archived)
        .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt)),
    [notes]
  );

  const activeNote: NoteItem | undefined =
    visible.find((n) => n.id === selectedId) ?? visible[0];

  const createNote = async () => {
    const nowIso = new Date().toISOString();
    const id = createId('note');
    await db.notes.add({
      id,
      title: '',
      content: '',
      category: defaultCategory,
      sectionId,
      pinned: false,
      archived: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    setSelectedId(id);
  };

  const updateNote = async (id: string, patch: Partial<NoteItem>) => {
    await db.notes.update(id, { ...patch, updatedAt: new Date().toISOString() });
    setSaveState('saved');
    window.setTimeout(() => setSaveState('idle'), 900);
  };

  const convertToTask = async (note: NoteItem) => {
    await db.tasks.add({
      id: createId('tsk'),
      title: note.title.trim() || `${sectionLabel} task`,
      description: note.content.slice(0, 140),
      bucket: 'plan',
      date: getTodayKey(),
      priority: 'medium',
      category: sectionLabel,
      completed: false,
      sortOrder: Date.now() % 10000,
      createdAt: new Date().toISOString(),
    });
    pushToast({ text: `Added "${note.title || sectionLabel + ' task'}" to Today's Plan.`, variant: 'success' });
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-[380px]">
      <section className="lg:col-span-4 nap-card p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="nap-card-label">
            <FileText className="h-3.5 w-3.5 text-[var(--nap-accent-bright)]" />
            {sectionLabel} Notes
          </div>
          <button
            type="button"
            onClick={() => void createNote()}
            className="nap-glow-btn inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            New
          </button>
        </div>

        <ul className="flex-1 space-y-1.5 overflow-y-auto pr-0.5 max-h-[420px]">
          {visible.length === 0 ? (
            <li className="py-10 text-center space-y-1">
              <div className="text-xs font-medium text-[var(--nap-text-secondary)]">
                No {sectionLabel.toLowerCase()} notes yet.
              </div>
              <div className="text-[11px] text-[var(--nap-text-muted)]">
                Notes created here also appear in INSIGHTS → Notes.
              </div>
            </li>
          ) : (
            visible.map((n) => {
              const selected = activeNote?.id === n.id;
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(n.id)}
                    className={`w-full rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[var(--nap-accent-bright)]/55 bg-[var(--nap-accent)]/12'
                        : 'border-white/[0.07] bg-black/20 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--nap-text-main)] truncate">
                        {n.title || 'Untitled note'}
                      </span>
                      {n.pinned && <Pin className="h-3 w-3 text-[var(--nap-accent-bright)] shrink-0" />}
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--nap-text-secondary)] line-clamp-2">
                      {n.content || 'Start writing...'}
                    </p>
                    <div className="mt-1 text-[10px] text-[var(--nap-text-muted)] tabular-nums">
                      {n.updatedAt.slice(0, 10)}
                    </div>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </section>

      <section className="lg:col-span-8 nap-card p-5 flex flex-col">
        {activeNote ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2 text-[11px] text-[var(--nap-text-muted)]">
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[var(--nap-text-secondary)]">
                  {sectionLabel}
                </span>
                {saveState === 'saved' && (
                  <span className="inline-flex items-center gap-1 text-[var(--nap-accent-bright)]">
                    <Check className="h-3 w-3" /> Saved
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void convertToTask(activeNote)}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--nap-accent)]/30 bg-[var(--nap-accent)]/10 px-3 py-1 text-xs font-medium text-[var(--nap-accent-bright)] hover:bg-[var(--nap-accent)]/20 cursor-pointer"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  To Task
                </button>
                <button
                  type="button"
                  onClick={() => void updateNote(activeNote.id, { pinned: !activeNote.pinned })}
                  className={`rounded-full border p-1.5 cursor-pointer ${
                    activeNote.pinned
                      ? 'border-[var(--nap-accent-bright)] bg-[var(--nap-accent)]/20 text-[var(--nap-accent-bright)]'
                      : 'border-white/10 text-[var(--nap-text-secondary)] hover:text-[var(--nap-text-main)]'
                  }`}
                  aria-label={activeNote.pinned ? 'Unpin note' : 'Pin note'}
                >
                  <Pin className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void deleteNote(activeNote.id)}
                  className="rounded-full border border-white/10 p-1.5 text-[var(--nap-text-secondary)] hover:text-[#EAB4BF] cursor-pointer"
                  aria-label="Delete note"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <input
              value={activeNote.title}
              onChange={(e) => void updateNote(activeNote.id, { title: e.target.value })}
              placeholder="Note title..."
              className="mt-3.5 bg-transparent font-display text-2xl sm:text-3xl font-bold text-[var(--nap-text-main)] placeholder:text-[var(--nap-text-muted)] focus:outline-none"
            />
            <textarea
              value={activeNote.content}
              onChange={(e) => void updateNote(activeNote.id, { content: e.target.value })}
              placeholder={
                placeholder ?? `Capture reflections, observations, or ideas for ${sectionLabel}...`
              }
              className="mt-3 flex-1 min-h-[240px] resize-none bg-transparent text-sm leading-relaxed text-[var(--nap-text-main)] placeholder:text-[var(--nap-text-muted)] focus:outline-none"
            />
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center text-center gap-3 py-12">
            <FileText className="h-9 w-9 text-[var(--nap-accent)]/45" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-[var(--nap-text-secondary)]">
                Keep {sectionLabel.toLowerCase()} reflections in one place.
              </p>
              <p className="text-xs text-[var(--nap-text-muted)]">
                Contextual notes stay linked to this section and remain searchable in Notes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void createNote()}
              className="nap-glow-btn rounded-full px-4 py-2 text-xs cursor-pointer"
            >
              Add {sectionLabel} Note
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
