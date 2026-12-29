import { useState } from 'react';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import { db } from '../../db/database';
import type { ReadingItem } from '../../types/models';

interface ReadingCardProps {
  dateKey: string;
  pagesToday: number;
  pagesThisWeek: number;
  target: number;
  bookTitle: string;
  activeBooks?: ReadingItem[];
  onOpenLibrary?: () => void;
}

export function ReadingCard({
  dateKey,
  pagesToday,
  pagesThisWeek,
  target,
  bookTitle,
  activeBooks = [],
  onOpenLibrary,
}: ReadingCardProps) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(bookTitle);
  const safeTarget = Math.max(1, target);
  const pct = Math.min(100, Math.round((pagesToday / safeTarget) * 100));
  const remaining = Math.max(0, safeTarget - pagesToday);

  const linkedBook = activeBooks.find(
    (b) => b.title.trim().toLowerCase() === bookTitle.trim().toLowerCase()
  );

  const adjustPages = async (delta: number) => {
    const next = Math.max(0, Math.min(500, pagesToday + delta));
    const appliedDelta = next - pagesToday;
    await db.readingLogs.put({
      date: dateKey,
      pages: next,
      target: safeTarget,
      bookTitle,
      updatedAt: new Date().toISOString(),
    });
    // UX-08: Sync delta straight into the linked Reading Room book record when matched
    if (linkedBook && appliedDelta !== 0) {
      await db.readingItems.update(linkedBook.id, {
        pagesRead: Math.max(0, (linkedBook.pagesRead ?? 0) + appliedDelta),
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const commitTitle = async () => {
    setEditingTitle(false);
    const clean = titleDraft.trim();
    if (!clean) {
      setTitleDraft(bookTitle);
      return;
    }
    await db.settings.update('default', { currentBookTitle: clean, updatedAt: new Date().toISOString() });
    await db.readingLogs.put({
      date: dateKey,
      pages: pagesToday,
      target: safeTarget,
      bookTitle: clean,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <section className="nap-card flex flex-col justify-between p-4 min-h-[186px]">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="nap-card-label">
            <span className="nap-icon-badge">
              <BookOpen className="h-3 w-3 stroke-[2.5]" />
            </span>
            Reading
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[11px] text-[var(--nap-text-muted)]">today</span>
            {onOpenLibrary && (
              <button
                type="button"
                onClick={onOpenLibrary}
                title="Open Reading Room in Insights"
                aria-label="Open Reading Room in Insights"
                className="rounded-md p-0.5 text-[var(--nap-text-muted)] hover:text-[var(--nap-accent-bright)] cursor-pointer transition-colors"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-2">
          {activeBooks.length > 0 && !editingTitle ? (
            <div className="flex items-center gap-1">
              <select
                aria-label="Current book from Reading Room"
                value={linkedBook?.title ?? (bookTitle || activeBooks[0].title)}
                onChange={(e) => {
                  const next = e.target.value;
                  if (next === '__custom__') {
                    setTitleDraft(bookTitle);
                    setEditingTitle(true);
                    return;
                  }
                  void db.settings.update('default', {
                    currentBookTitle: next,
                    updatedAt: new Date().toISOString(),
                  });
                }}
                className="nap-pill-input w-full rounded-lg px-2 py-1 text-xs bg-[var(--nap-bg-deep)] truncate"
              >
                {activeBooks.map((b) => (
                  <option key={b.id} value={b.title}>
                    {b.title}
                  </option>
                ))}
                {!linkedBook && bookTitle && (
                  <option value={bookTitle}>{bookTitle}</option>
                )}
                <option value="__custom__">+ Custom title...</option>
              </select>
            </div>
          ) : editingTitle ? (
            <input
              autoFocus
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={() => void commitTitle()}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void commitTitle();
                if (e.key === 'Escape') {
                  setTitleDraft(bookTitle);
                  setEditingTitle(false);
                }
              }}
              className="nap-pill-input w-full rounded-lg px-2 py-0.5 text-xs"
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                setTitleDraft(bookTitle);
                setEditingTitle(true);
              }}
              className="text-xs font-medium text-[var(--nap-text-main)] hover:text-[var(--nap-accent-bright)] truncate max-w-full cursor-pointer"
              title="Click to set your current book"
            >
              {bookTitle || 'Add current book'}
            </button>
          )}
        </div>
      </div>

      <div className="my-2">
        <div className="flex items-baseline gap-1.5 font-display leading-none tabular-nums">
          <span className="text-[44px] font-bold text-[var(--nap-text-main)] tracking-tight">{pagesToday}</span>
          <span className="text-base font-medium text-[var(--nap-text-secondary)]">/ {safeTarget} pages</span>
        </div>
        <div className="mt-2.5 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${pct}%`,
              background: 'linear-gradient(90deg, var(--nap-accent), var(--nap-accent-soft))',
              boxShadow: '0 0 10px rgba(var(--nap-accent-rgb), 0.7)',
            }}
          />
        </div>
        <p className="mt-1.5 text-[11px] text-[var(--nap-text-secondary)] tabular-nums">
          {remaining > 0 ? `${remaining} to go` : 'Goal hit'} · {pagesThisWeek} this week
        </p>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        <button
          type="button"
          disabled={pagesToday <= 0}
          onClick={() => void adjustPages(-5)}
          className="rounded-full border border-white/10 bg-white/[0.04] py-1 text-[11px] font-semibold text-[var(--nap-text-secondary)] hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
        >
          -5
        </button>
        <button
          type="button"
          disabled={pagesToday <= 0}
          onClick={() => void adjustPages(-1)}
          className="rounded-full border border-white/10 bg-white/[0.04] py-1 text-[11px] font-semibold text-[var(--nap-text-secondary)] hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
        >
          -1
        </button>
        <button
          type="button"
          onClick={() => void adjustPages(1)}
          className="nap-glow-btn rounded-full py-1 text-[11px] font-bold cursor-pointer"
        >
          +1
        </button>
        <button
          type="button"
          onClick={() => void adjustPages(5)}
          className="nap-glow-btn rounded-full py-1 text-[11px] font-bold cursor-pointer"
        >
          +5
        </button>
      </div>
    </section>
  );
}
