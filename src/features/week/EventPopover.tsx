import { useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { EVENT_CATEGORY_COLORS } from '../../db/seedData';
import { formatMinutesInput, parseTimeInput } from '../../lib/dates';
import type { CalendarEvent, EventCategory } from '../../types/models';
import { ModalDialog } from '../../components/ui/ModalDialog';

interface EventPopoverProps {
  event: CalendarEvent;
  isNew: boolean;
  onSave: (event: CalendarEvent) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClose: () => void;
}

const DAY_PILLS = [
  { label: 'M', dow: 1 },
  { label: 'T', dow: 2 },
  { label: 'W', dow: 3 },
  { label: 'T', dow: 4 },
  { label: 'F', dow: 5 },
  { label: 'S', dow: 6 },
  { label: 'S', dow: 0 },
];

const CATEGORIES: Array<{ id: EventCategory; label: string; color: string }> = [
  { id: 'focus', label: 'Focus', color: EVENT_CATEGORY_COLORS.focus },
  { id: 'health', label: 'Health', color: EVENT_CATEGORY_COLORS.health },
  { id: 'social', label: 'Social', color: EVENT_CATEGORY_COLORS.social },
  { id: 'routine', label: 'Routine', color: EVENT_CATEGORY_COLORS.routine },
  { id: 'personal', label: 'Personal', color: EVENT_CATEGORY_COLORS.personal },
  { id: 'other', label: 'Other', color: EVENT_CATEGORY_COLORS.other },
];

const LENGTH_OPTIONS = [15, 30, 45, 60, 90, 120, 150, 180, 240];

export function EventPopover({ event, isNew, onSave, onDelete, onClose }: EventPopoverProps) {
  const [title, setTitle] = useState(event.title);
  const [description, setDescription] = useState(event.description ?? '');
  const [date, setDate] = useState(event.date);
  const [allDay, setAllDay] = useState(event.allDay);
  const [startTime, setStartTime] = useState(formatMinutesInput(event.startMinutes));
  const [durationMinutes, setDurationMinutes] = useState(event.durationMinutes);
  const [category, setCategory] = useState<EventCategory>(event.category);
  const [color, setColor] = useState(event.color);
  const [repeatDays, setRepeatDays] = useState<number[]>(event.repeatDays ?? []);
  const [completed, setCompleted] = useState(event.completed);

  const toggleRepeat = (dow: number) => {
    setRepeatDays((prev) =>
      prev.includes(dow) ? prev.filter((d) => d !== dow) : [...prev, dow]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    await onSave({
      ...event,
      title: clean,
      description: description.trim() || undefined,
      date,
      allDay,
      startMinutes: parseTimeInput(startTime),
      durationMinutes,
      category,
      color,
      repeatDays,
      completed,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <ModalDialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={isNew ? 'New Event' : 'Edit Event'}
      maxWidthClass="max-w-sm"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex items-center gap-2">
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Event title"
            required
            className="nap-pill-input flex-1 rounded-xl px-3 py-2 text-sm font-semibold"
          />
        </div>

        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional description or location"
          className="nap-pill-input w-full rounded-xl px-3 py-1.5 text-xs placeholder:text-[var(--nap-text-muted)]"
        />

        <div className="space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-3">
            <label className="text-[var(--nap-text-secondary)] font-medium">Starts on</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="nap-pill-input rounded-lg px-2.5 py-1.5 text-xs tabular-nums"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-[var(--nap-text-secondary)] font-medium">All day</span>
            <button
              type="button"
              role="switch"
              aria-checked={allDay}
              onClick={() => setAllDay((v) => !v)}
              className={`relative h-5 w-9 rounded-full transition-colors cursor-pointer ${
                allDay ? 'bg-[var(--nap-accent-bright)]' : 'bg-white/20'
              }`}
            >
              <span
                className={`absolute top-0.5 h-4 w-4 rounded-full transition-all ${
                  allDay ? 'left-4.5 bg-[var(--nap-accent-ink)]' : 'left-0.5 bg-white/85'
                }`}
              />
            </button>
          </div>

          {!allDay && (
            <>
              <div className="flex items-center justify-between gap-3">
                <label className="text-[var(--nap-text-secondary)] font-medium">Starts</label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="nap-pill-input rounded-lg px-2.5 py-1.5 text-xs tabular-nums"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <label className="text-[var(--nap-text-secondary)] font-medium">Length</label>
                <select
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="nap-pill-input rounded-lg px-2.5 py-1.5 text-xs bg-[var(--nap-bg-deep)]"
                >
                  {LENGTH_OPTIONS.map((mins) => (
                    <option key={mins} value={mins}>
                      {mins < 60
                        ? `${mins} min`
                        : mins % 60 === 0
                          ? `${mins / 60} ${mins === 60 ? 'hour' : 'hours'}`
                          : `${Math.floor(mins / 60)}h ${mins % 60}m`}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {/* Category colors */}
          <div>
            <div className="text-[var(--nap-text-secondary)] font-medium mb-1.5">Category</div>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategory(cat.id);
                      setColor(cat.color);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium border cursor-pointer transition-all ${
                      active
                        ? 'border-[var(--nap-accent-bright)] text-white bg-white/10'
                        : 'border-white/10 text-[var(--nap-text-secondary)] hover:text-white'
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }} />
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Repeats every pills matching reference video */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div>
              <div className="text-[var(--nap-text-secondary)] font-medium">Repeats every</div>
              <div className="text-[11px] text-[var(--nap-text-muted)]">tap a day to add or drop it</div>
            </div>
            <div className="flex items-center gap-1">
              {DAY_PILLS.map((dp) => {
                const active = repeatDays.includes(dp.dow);
                return (
                  <button
                    key={dp.dow}
                    type="button"
                    onClick={() => toggleRepeat(dp.dow)}
                    className={`h-6 w-6 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-[var(--nap-accent-soft)] text-[var(--nap-bg-canvas)] shadow-[0_0_12px_rgba(var(--nap-accent-rgb),0.65)]'
                        : 'bg-white/10 text-[var(--nap-text-secondary)] hover:bg-white/20'
                    }`}
                  >
                    {dp.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer action bar matching video: Save | Done | Delete */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
          <div className="flex items-center gap-2">
            <button type="submit" className="nap-glow-btn rounded-xl px-4 py-1.5 text-xs cursor-pointer">
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setCompleted((v) => !v);
                void onSave({
                  ...event,
                  title: title.trim() || event.title,
                  description: description.trim() || undefined,
                  date,
                  allDay,
                  startMinutes: parseTimeInput(startTime),
                  durationMinutes,
                  category,
                  color,
                  repeatDays,
                  completed: !completed,
                  updatedAt: new Date().toISOString(),
                });
              }}
              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                completed
                  ? 'border-[var(--nap-accent)]/50 bg-[var(--nap-accent)]/20 text-[var(--nap-accent-bright)]'
                  : 'border-white/15 bg-white/5 text-[var(--nap-text-main)] hover:bg-white/10'
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              Done
            </button>
          </div>

          {!isNew && (
            <button
              type="button"
              onClick={() => void onDelete(event.id)}
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs text-[#EAB4BF] hover:bg-[#EAB4BF]/10 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          )}
        </div>
      </form>
    </ModalDialog>
  );
}
