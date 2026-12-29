import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { BookOpen, FileText, FlaskConical, Plus, Trash2 } from 'lucide-react';
import { db, createId } from '../../db/database';
import type { ReadingCollection, ReadingItem, ReadingStatus } from '../../types/models';
import { useToast } from '../../components/ui/ToastProvider';
import { ModalDialog } from '../../components/ui/ModalDialog';
import { ArtReadingRoom } from '../../components/art/Illustrations';

const COLLECTIONS: Array<{
  id: ReadingCollection;
  label: string;
  emptyText: string;
  icon: typeof BookOpen;
  authorLabel: string;
  topicPlaceholder: string;
}> = [
  {
    id: 'books',
    label: 'Books',
    emptyText: 'No books here yet — start with an accessible short book.',
    icon: BookOpen,
    authorLabel: 'Author',
    topicPlaceholder: 'Genre / subject',
  },
  {
    id: 'essays',
    label: 'Essays & Articles',
    emptyText: 'No essays or articles queued yet — add an interesting piece to explore.',
    icon: FileText,
    authorLabel: 'Author / Publication',
    topicPlaceholder: 'Topic (e.g. Science, History, Philosophy)',
  },
  {
    id: 'papers',
    label: 'Research Papers',
    emptyText: 'No research papers saved yet — collect papers that spark curiosity.',
    icon: FlaskConical,
    authorLabel: 'Authors / Venue',
    topicPlaceholder: 'Research area (e.g. Astrophysics, AI, Physics)',
  },
];

const STATUS_LABELS: Record<ReadingStatus, string> = {
  planned: 'Want to read',
  reading: 'Currently reading',
  completed: 'Completed',
};

export function ReadingRoom() {
  const [collection, setCollection] = useState<ReadingCollection>('books');
  const [statusFilter, setStatusFilter] = useState<ReadingStatus | 'all'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ReadingItem | null>(null);
  const [title, setTitle] = useState('');
  const [authorOrSource, setAuthorOrSource] = useState('');
  const [topic, setTopic] = useState('');
  const [status, setStatus] = useState<ReadingStatus>('planned');
  const [notes, setNotes] = useState('');
  const { pushToast } = useToast();

  const items = useLiveQuery(() => db.readingItems.toArray(), []) ?? [];
  const meta = COLLECTIONS.find((c) => c.id === collection)!;

  const filtered = useMemo(
    () =>
      items
        .filter((i) => i.collection === collection)
        .filter((i) => statusFilter === 'all' || i.status === statusFilter)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [items, collection, statusFilter]
  );

  const countFor = (col: ReadingCollection) => items.filter((i) => i.collection === col).length;

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setAuthorOrSource('');
    setTopic('');
    setStatus('planned');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (item: ReadingItem) => {
    setEditing(item);
    setTitle(item.title);
    setAuthorOrSource(item.authorOrSource ?? '');
    setTopic(item.topic ?? '');
    setStatus(item.status);
    setNotes(item.notes);
    setModalOpen(true);
  };

  const saveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    const nowIso = new Date().toISOString();
    if (editing) {
      await db.readingItems.update(editing.id, {
        title: clean,
        authorOrSource: authorOrSource.trim() || undefined,
        topic: topic.trim() || undefined,
        status,
        notes: notes.trim(),
        updatedAt: nowIso,
      });
      pushToast({ text: 'Reading item updated.', variant: 'success' });
    } else {
      await db.readingItems.add({
        id: createId('ri'),
        collection,
        title: clean,
        authorOrSource: authorOrSource.trim() || undefined,
        topic: topic.trim() || undefined,
        status,
        notes: notes.trim(),
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      pushToast({ text: `Added "${clean}" to ${meta.label}.`, variant: 'success' });
    }
    setModalOpen(false);
  };

  const updateStatus = async (item: ReadingItem, nextStatus: ReadingStatus) => {
    await db.readingItems.update(item.id, {
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    });
  };

  const deleteItem = async (id: string) => {
    const snapshot = await db.readingItems.get(id);
    await db.readingItems.delete(id);
    setModalOpen(false);
    if (snapshot) {
      pushToast({
        text: `Removed "${snapshot.title}" from Reading Room.`,
        variant: 'undo',
        onUndo: async () => {
          await db.readingItems.put(snapshot);
        },
      });
    }
  };

  return (
    <div className="space-y-3">
      {/* Collection Switcher */}
      <section className="nap-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {COLLECTIONS.map((col) => {
            const Icon = col.icon;
            const active = collection === col.id;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => {
                  setCollection(col.id);
                  setStatusFilter('all');
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'nap-nav-active'
                    : 'border border-white/10 bg-white/[0.04] text-[var(--nap-text-secondary)] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{col.label}</span>
                <span className="ml-0.5 text-[10px] opacity-75 tabular-nums">{countFor(col.id)}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="nap-glow-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Add to {meta.label}
        </button>
      </section>

      {/* Status Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'planned', 'reading', 'completed'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-full px-3 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                statusFilter === s
                  ? 'bg-white/15 text-white border border-white/25'
                  : 'bg-white/[0.03] text-[var(--nap-text-secondary)] border border-transparent hover:text-white'
              }`}
            >
              {s === 'all' ? 'All' : STATUS_LABELS[s]}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-[var(--nap-text-muted)]">
          Manage your queue, active reads, completed works, and notes in one place.
        </span>
      </div>

      {/* Items Grid */}
      {filtered.length === 0 ? (
        <section className="nap-card p-10 flex flex-col items-center text-center gap-2.5">
          <ArtReadingRoom className="w-32 h-22 opacity-90" />
          <div className="text-sm font-medium text-[var(--nap-text-secondary)]">{meta.emptyText}</div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add first entry
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((item) => (
            <article key={item.id} className="nap-card p-4 flex flex-col gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[var(--nap-text-main)] leading-snug">{item.title}</h3>
                  {item.authorOrSource && (
                    <div className="text-[11px] text-[var(--nap-text-secondary)] mt-0.5">{item.authorOrSource}</div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="text-[11px] text-[var(--nap-text-secondary)] hover:text-white cursor-pointer shrink-0"
                >
                  Edit
                </button>
              </div>

              {item.topic && (
                <span className="self-start rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] text-[var(--nap-text-secondary)]">
                  {item.topic}
                </span>
              )}

              {typeof item.pagesRead === 'number' && item.pagesRead > 0 && (
                <div className="text-[11px] font-medium text-[var(--nap-accent-bright)] tabular-nums">
                  {item.pagesRead} pages logged{item.totalPages ? ` / ${item.totalPages}` : ''}
                </div>
              )}

              {item.notes && (
                <p className="text-xs text-[var(--nap-text-secondary)] leading-relaxed line-clamp-3">{item.notes}</p>
              )}

              <div className="mt-auto pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2">
                <select
                  value={item.status}
                  aria-label={`Reading status for ${item.title}`}
                  onChange={(e) => void updateStatus(item, e.target.value as ReadingStatus)}
                  className="nap-pill-input rounded-lg px-2 py-1 text-[11px] bg-[var(--nap-bg-canvas)]"
                >
                  <option value="planned">Want to read</option>
                  <option value="reading">Currently reading</option>
                  <option value="completed">Completed</option>
                </select>
                <span className="text-[10px] text-[var(--nap-text-muted)] tabular-nums">
                  {item.updatedAt.slice(0, 10)}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      <ModalDialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? 'Edit Entry' : `Add to ${meta.label}`}
      >
        <form onSubmit={saveItem} className="space-y-3">
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">{meta.authorLabel}</label>
                <input
                  value={authorOrSource}
                  onChange={(e) => setAuthorOrSource(e.target.value)}
                  className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ReadingStatus)}
                  className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm bg-[var(--nap-bg-deep)]"
                >
                  <option value="planned">Want to read</option>
                  <option value="reading">Currently reading</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Topic</label>
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder={meta.topicPlaceholder}
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[var(--nap-text-secondary)]">Notes / Key ideas</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Observations, concepts, or personal reflections..."
                className="nap-pill-input mt-1 w-full rounded-xl px-3 py-2 text-sm resize-none"
              />
            </div>
            <div className="flex items-center justify-between pt-2">
              {editing ? (
                <button
                  type="button"
                  onClick={() => void deleteItem(editing.id)}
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
                  onClick={() => setModalOpen(false)}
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
      </ModalDialog>
    </div>
  );
}
