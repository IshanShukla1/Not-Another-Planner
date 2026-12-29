import { useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Plus,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { db, createId } from '../../db/database';
import { EVENT_CATEGORY_COLORS } from '../../db/seedData';
import { computeWeekStats, isEventOnDate, isHabitScheduledOn } from '../../lib/analytics';
import {
  formatMinutes,
  formatWeekRange,
  getDayNumber,
  getDayOfWeek,
  getDayShort,
  getHourLabel,
  getTodayKey,
  getWeekDates,
  shiftDateKey,
} from '../../lib/dates';
import { parseQuickText } from '../../lib/nlpParser';
import type { AppSettings, CalendarEvent, TimeFormat } from '../../types/models';
import { useToast } from '../../components/ui/ToastProvider';
import { EventPopover } from './EventPopover';

interface WeekViewProps {
  settings: AppSettings;
}

const HOUR_HEIGHT = 48; // px per hour
const QUICK_CHIPS = [
  'pilates every mon wed fri 8am',
  'focus block thu 2pm for 45 min',
  'date night sat 7:30pm',
  "mom's birthday jan 20",
];

function DraggableEventBlock({
  event,
  dateKey,
  topPx,
  heightPx,
  timeFormat,
  onClick,
  onResizeEnd,
}: {
  event: CalendarEvent;
  dateKey: string;
  topPx: number;
  heightPx: number;
  timeFormat: TimeFormat;
  onClick: () => void;
  onResizeEnd: (newDurationMinutes: number) => void;
}) {
  const dragId = `${event.id}::${dateKey}`;
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: dragId,
    data: { event, fromDate: dateKey },
  });

  const handleResizePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const startY = e.clientY;
    const origDur = event.durationMinutes;
    const onMove = (mv: PointerEvent) => {
      void mv;
    };
    const onUp = (up: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      const deltaPx = up.clientY - startY;
      const deltaMins = Math.round((deltaPx / HOUR_HEIGHT) * 60 / 15) * 15;
      const nextDur = Math.max(15, Math.min(480, origDur + deltaMins));
      if (nextDur !== origDur) {
        onResizeEnd(nextDur);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const style: React.CSSProperties = {
    top: `${topPx}px`,
    height: `${Math.max(24, heightPx - 2)}px`,
    backgroundColor: `${event.color}D9`,
    borderColor: event.completed ? 'rgba(var(--nap-accent-rgb),0.7)' : 'rgba(165, 224, 180, 0.38)',
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    opacity: isDragging ? 0.35 : event.completed ? 0.72 : 1,
    zIndex: isDragging ? 30 : 10,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="group absolute left-1 right-1 rounded-lg border px-2 py-1 text-left cursor-grab active:cursor-grabbing select-none overflow-hidden shadow-[0_4px_14px_rgba(0,0,0,0.35)] hover:border-[var(--nap-accent-bright)]/75 hover:brightness-110 transition-[border-color,filter]"
    >
      <div className="flex items-start justify-between gap-1">
        <div className={`text-[11px] font-semibold leading-tight truncate text-[var(--nap-text-main)] ${event.completed ? 'line-through' : ''}`}>
          {event.title}
        </div>
        {event.completed && <Check className="h-3 w-3 shrink-0 text-[var(--nap-accent-bright)]" />}
      </div>
      {heightPx >= 36 && (
        <div className="text-[10px] text-[var(--nap-text-main)]/80 leading-tight tabular-nums mt-0.5">
          {formatMinutes(event.startMinutes, timeFormat)}
        </div>
      )}
      {/* Bottom resize handle */}
      <div
        onPointerDown={handleResizePointerDown}
        onClick={(e) => e.stopPropagation()}
        title="Drag to resize duration"
        className="absolute bottom-0 left-2 right-2 h-2 cursor-ns-resize opacity-45 sm:opacity-35 sm:group-hover:opacity-100 sm:focus-within:opacity-100 bg-white/35 rounded-t transition-opacity"
      />
    </div>
  );
}

function DroppableSlot({
  dateKey,
  hour,
  isTodayCol,
  onClick,
}: {
  dateKey: string;
  hour: number;
  isTodayCol: boolean;
  onClick: () => void;
}) {
  const id = `slot::${dateKey}::${hour}`;
  const { isOver, setNodeRef } = useDroppable({
    id,
    data: { dateKey, hour },
  });

  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={onClick}
      aria-label={`Add event on ${dateKey} at ${hour}:00`}
      style={{ height: `${HOUR_HEIGHT}px` }}
      className={`block w-full border-b border-white/[0.06] text-left transition-colors cursor-pointer ${
        isOver
          ? 'bg-[var(--nap-accent)]/25 ring-1 ring-inset ring-[var(--nap-accent-bright)] border-dashed'
          : isTodayCol
            ? 'hover:bg-[var(--nap-accent)]/10'
            : 'hover:bg-white/[0.04]'
      }`}
    />
  );
}

export function WeekView({ settings }: WeekViewProps) {
  const todayKey = getTodayKey();
  const [anchorDate, setAnchorDate] = useState(todayKey);
  const [mobileDay, setMobileDay] = useState(todayKey);
  const [quickInput, setQuickInput] = useState('');
  const [showEarlier, setShowEarlier] = useState(false);
  const [showLater, setShowLater] = useState(false);
  const [editing, setEditing] = useState<{ event: CalendarEvent; isNew: boolean } | null>(null);
  const [activeDrag, setActiveDrag] = useState<CalendarEvent | null>(null);
  const [nowMinutes, setNowMinutes] = useState(() => {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  });
  const { pushToast } = useToast();

  useEffect(() => {
    const id = window.setInterval(() => {
      const n = new Date();
      setNowMinutes(n.getHours() * 60 + n.getMinutes());
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const weekKeys = useMemo(
    () => getWeekDates(anchorDate, settings.weekStart),
    [anchorDate, settings.weekStart]
  );

  const data = useLiveQuery(async () => {
    const [events, habits, habitCompletions, tasks, moveLogs, sleepLogs] = await Promise.all([
      db.calendarEvents.toArray(),
      db.habits.toArray(),
      db.habitCompletions.toArray(),
      db.tasks.toArray(),
      db.moveLogs.toArray(),
      db.sleepLogs.toArray(),
    ]);
    return { events, habits, habitCompletions, tasks, moveLogs, sleepLogs };
  }, []);

  const startHour = showEarlier ? 0 : 7;
  const endHour = showLater ? 24 : 21;
  const hours = useMemo(
    () => Array.from({ length: endHour - startHour }, (_, i) => startHour + i),
    [startHour, endHour]
  );

  const stats = useMemo(() => {
    if (!data) return null;
    return computeWeekStats({
      anchorDateKey: anchorDate,
      weekStart: settings.weekStart,
      habits: data.habits,
      habitCompletions: data.habitCompletions,
      tasks: data.tasks,
      events: data.events,
      moveLogs: data.moveLogs,
      sleepLogs: data.sleepLogs,
    });
  }, [anchorDate, data, settings.weekStart]);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = quickInput.trim();
    if (!clean) return;
    const parsed = parseQuickText(clean, anchorDate);
    const nowIso = new Date().toISOString();
    const cat = /gym|pilates|run|walk|dentist|workout/i.test(parsed.title)
      ? 'health'
      : /call|lunch|dinner|date|birthday/i.test(parsed.title)
        ? 'social'
        : 'focus';
    const newEvt: CalendarEvent = {
      id: createId('evt'),
      title: parsed.title,
      date: parsed.date || anchorDate,
      startMinutes: parsed.startMinutes ?? 9 * 60,
      durationMinutes: parsed.durationMinutes ?? 60,
      allDay: false,
      category: cat,
      color: EVENT_CATEGORY_COLORS[cat],
      repeatDays: parsed.repeatDays ?? [],
      completed: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await db.calendarEvents.add(newEvt);
    setQuickInput('');
    pushToast({
      text: `Added "${newEvt.title}" on ${newEvt.date} at ${formatMinutes(newEvt.startMinutes, settings.timeFormat)}.`,
      variant: 'success',
    });
  };

  const openNewSlot = (dateKey: string, hour: number) => {
    const nowIso = new Date().toISOString();
    setEditing({
      isNew: true,
      event: {
        id: createId('evt'),
        title: '',
        date: dateKey,
        startMinutes: hour * 60,
        durationMinutes: 60,
        allDay: false,
        category: 'focus',
        color: EVENT_CATEGORY_COLORS.focus,
        repeatDays: [],
        completed: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    });
  };

  const handleSaveEvent = async (ev: CalendarEvent) => {
    await db.calendarEvents.put(ev);
    setEditing(null);
    pushToast({ text: `Saved "${ev.title}".`, variant: 'success' });
  };

  const handleDeleteEvent = async (id: string) => {
    const existing = await db.calendarEvents.get(id);
    await db.calendarEvents.delete(id);
    setEditing(null);
    if (existing) {
      pushToast({
        text: `Deleted "${existing.title}".`,
        variant: 'undo',
        onUndo: async () => {
          await db.calendarEvents.put(existing);
        },
      });
    }
  };

  const handleDragStart = (e: DragStartEvent) => {
    const payload = e.active.data.current as { event?: CalendarEvent } | undefined;
    if (payload?.event) setActiveDrag(payload.event);
  };

  const handleDragEnd = async (e: DragEndEvent) => {
    setActiveDrag(null);
    if (!e.over) return;
    const activeData = e.active.data.current as { event: CalendarEvent; fromDate: string } | undefined;
    const overData = e.over.data.current as { dateKey: string; hour: number } | undefined;
    if (!activeData || !overData) return;

    const prev = { ...activeData.event };
    const nextDate = overData.dateKey;
    const nextMinutes = overData.hour * 60;

    if (prev.date === nextDate && prev.startMinutes === nextMinutes) return;

    await db.calendarEvents.update(prev.id, {
      date: nextDate,
      startMinutes: nextMinutes,
      repeatDays: prev.repeatDays.length > 0 && nextDate !== activeData.fromDate ? [] : prev.repeatDays,
      updatedAt: new Date().toISOString(),
    });

    pushToast({
      text: `Moved "${prev.title}" to ${getDayShort(nextDate)} ${formatMinutes(nextMinutes, settings.timeFormat)}`,
      variant: 'undo',
      onUndo: async () => {
        await db.calendarEvents.put(prev);
      },
    });
  };

  const toggleHabitCompletion = async (habitId: string, dk: string) => {
    const id = `${habitId}_${dk}`;
    const existing = await db.habitCompletions.get(id);
    await db.habitCompletions.put({
      id,
      habitId,
      date: dk,
      completed: !existing?.completed,
      completedAt: new Date().toISOString(),
    });
  };

  const currentLineTop = ((nowMinutes - startHour * 60) / 60) * HOUR_HEIGHT;
  const activeHabits = data?.habits.filter((h) => !h.archived) ?? [];

  return (
    <div className="space-y-3">
      {/* Main Calendar Container */}
      <section className="nap-card overflow-hidden">
        {/* Top Hero Header with subtle emerald wash */}
        <div
          className="px-4 sm:px-5 pt-4 pb-3 border-b border-white/[0.08]"
          style={{
            background:
              'radial-gradient(60% 140% at 8% 0%, rgba(var(--nap-accent-rgb), 0.30) 0%, rgba(var(--nap-accent-rgb), 0.10) 55%, transparent 100%)',
          }}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-wide text-[var(--nap-text-main)] leading-none">
                {formatWeekRange(weekKeys)}
              </h1>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Previous week"
                  onClick={() => setAnchorDate((d) => shiftDateKey(d, -7))}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[var(--nap-text-main)] hover:bg-white/10 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setAnchorDate(todayKey)}
                  className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-[var(--nap-text-main)] hover:bg-white/15 cursor-pointer"
                >
                  This week
                </button>
                <button
                  type="button"
                  aria-label="Next week"
                  onClick={() => setAnchorDate((d) => shiftDateKey(d, 7))}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[var(--nap-text-main)] hover:bg-white/10 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <input
                  type="date"
                  value={anchorDate}
                  aria-label="Jump to date"
                  onChange={(e) => {
                    if (e.target.value) setAnchorDate(e.target.value);
                  }}
                  className="nap-pill-input ml-1 rounded-full px-2.5 py-1 text-[11px] tabular-nums"
                />
              </div>
            </div>

            {/* Natural-language quick-add input matching video */}
            <form onSubmit={handleQuickAdd} className="w-full lg:w-[340px]">
              <input
                value={quickInput}
                onChange={(e) => setQuickInput(e.target.value)}
                placeholder="Type it like you would say it: dentist tue 4pm"
                aria-label="Quick add calendar event"
                className="nap-pill-input w-full rounded-xl px-3.5 py-2 text-xs sm:text-[13px] border-[var(--nap-accent-bright)]/45 shadow-[0_0_20px_-8px_rgba(var(--nap-accent-rgb),0.65)]"
              />
            </form>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setQuickInput(chip)}
                className="rounded-full border border-white/10 bg-black/25 px-2.5 py-0.5 text-[11px] text-[#B7CEC0] hover:border-[var(--nap-accent-bright)]/45 hover:text-white cursor-pointer transition-colors"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Day Strip + Agenda View (< md) — zero forced horizontal scrolling or drag-only reschedule */}
        <div className="md:hidden p-3 space-y-3">
          <div className="grid grid-cols-7 gap-1">
            {weekKeys.map((dk) => {
              const isToday = dk === todayKey;
              const isSelected = weekKeys.includes(mobileDay) ? dk === mobileDay : dk === anchorDate;
              const dayEventCount = (data?.events ?? []).filter((ev) => isEventOnDate(ev, dk)).length;
              return (
                <button
                  key={`m_${dk}`}
                  type="button"
                  onClick={() => setMobileDay(dk)}
                  className={`flex min-h-[56px] flex-col items-center justify-center rounded-xl border px-1 py-1.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[var(--nap-accent-bright)]/70 bg-[var(--nap-accent)]/22 text-[var(--nap-text-main)]'
                      : isToday
                        ? 'border-[var(--nap-accent-bright)]/35 bg-white/[0.04] text-[var(--nap-accent-bright)]'
                        : 'border-white/10 bg-black/25 text-[var(--nap-text-secondary)]'
                  }`}
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider">
                    {getDayShort(dk).slice(0, 1)}
                  </span>
                  <span className="font-display text-lg font-bold leading-none mt-0.5 tabular-nums">
                    {getDayNumber(dk)}
                  </span>
                  <span
                    className={`mt-1 h-1 w-1 rounded-full ${
                      dayEventCount > 0 ? 'bg-[var(--nap-accent-bright)]' : 'bg-transparent'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          {(() => {
            const activeMobileDate = weekKeys.includes(mobileDay) ? mobileDay : anchorDate;
            const dayEvents = (data?.events ?? [])
              .filter((ev) => isEventOnDate(ev, activeMobileDate))
              .sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.startMinutes - b.startMinutes);

            return (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[var(--nap-text-main)]">
                    {getDayShort(activeMobileDate)} {getDayNumber(activeMobileDate)}
                    {activeMobileDate === todayKey ? ' · Today' : ''}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const nowIso = new Date().toISOString();
                      setEditing({
                        event: {
                          id: createId('evt'),
                          title: '',
                          date: activeMobileDate,
                          startMinutes: 9 * 60,
                          durationMinutes: 60,
                          allDay: false,
                          category: 'focus',
                          color: EVENT_CATEGORY_COLORS.focus,
                          repeatDays: [],
                          completed: false,
                          createdAt: nowIso,
                          updatedAt: nowIso,
                        },
                        isNew: true,
                      });
                    }}
                    className="nap-glow-btn inline-flex min-h-[38px] items-center gap-1 rounded-full px-3.5 py-1.5 text-xs cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Event
                  </button>
                </div>

                {dayEvents.length === 0 ? (
                  <div className="nap-surface-well py-8 text-center text-xs text-[var(--nap-text-muted)]">
                    No events scheduled for this day.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {dayEvents.map((ev) => (
                      <button
                        key={`ma_${ev.id}`}
                        type="button"
                        onClick={() => setEditing({ event: ev, isNew: false })}
                        className="flex min-h-[56px] w-full items-center gap-3 rounded-xl border border-white/12 bg-black/30 px-3.5 py-2.5 text-left transition-colors active:bg-white/[0.06] cursor-pointer"
                      >
                        <span
                          className="h-8 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: ev.color }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-sm font-semibold truncate ${
                              ev.completed
                                ? 'line-through text-[var(--nap-text-muted)]'
                                : 'text-[var(--nap-text-main)]'
                            }`}
                          >
                            {ev.title}
                          </div>
                          <div className="text-[11px] text-[var(--nap-text-secondary)] tabular-nums">
                            {ev.allDay
                              ? 'All day'
                              : `${formatMinutes(ev.startMinutes, settings.timeFormat)} · ${ev.durationMinutes} min`}
                          </div>
                        </div>
                        <span className="text-[11px] font-medium text-[var(--nap-accent-bright)] shrink-0">
                          Edit
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Scrollable 7-Day Grid (desktop & tablet md+) */}
        <div className="hidden md:block overflow-x-auto">
          <div className="min-w-[820px]">
            {/* Day Column Headers */}
            <div className="grid grid-cols-[54px_repeat(7,minmax(0,1fr))] border-b border-white/[0.08]">
              <div />
              {weekKeys.map((dk) => {
                const isToday = dk === todayKey;
                const dow = getDayOfWeek(dk);
                const isWeekend = dow === 0 || dow === 6;
                return (
                  <div
                    key={dk}
                    className={`py-2.5 text-center border-l border-white/[0.06] ${
                      isToday
                        ? 'bg-gradient-to-b from-[var(--nap-accent)]/20 to-[var(--nap-accent)]/5'
                        : ''
                    }`}
                  >
                    <div
                      className={`text-[10px] font-bold tracking-[0.14em] ${
                        isToday
                          ? 'text-[var(--nap-accent-bright)]'
                          : isWeekend
                            ? 'text-[#EAB4BF]/90'
                            : 'text-[#89A596]'
                      }`}
                    >
                      {getDayShort(dk)}
                    </div>
                    <div
                      className={`font-display text-2xl font-bold leading-none mt-0.5 tabular-nums ${
                        isToday
                          ? 'text-[var(--nap-accent-bright)]'
                          : isWeekend
                            ? 'text-[#F2CCD4]'
                            : 'text-[var(--nap-text-main)]'
                      }`}
                    >
                      {getDayNumber(dk)}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* All-Day Event Banner Row (Board exam period, rest windows, multi-day milestones) */}
            {(data?.events ?? []).some((ev) => ev.allDay && weekKeys.some((dk) => isEventOnDate(ev, dk))) && (
              <div className="grid grid-cols-[54px_repeat(7,minmax(0,1fr))] border-b border-white/[0.08] bg-black/20">
                <div className="pr-2 py-1.5 text-right text-[10px] font-bold uppercase tracking-wider text-[var(--nap-text-muted)]">
                  All day
                </div>
                {weekKeys.map((dk) => {
                  const allDayHere = (data?.events ?? []).filter((ev) => ev.allDay && isEventOnDate(ev, dk));
                  return (
                    <div key={`ad_${dk}`} className="border-l border-white/[0.06] px-1 py-1 space-y-1">
                      {allDayHere.map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => setEditing({ event: ev, isNew: false })}
                          className="block w-full truncate rounded-md px-1.5 py-0.5 text-left text-[10px] font-semibold text-[var(--nap-text-main)] hover:brightness-110 cursor-pointer"
                          style={{ backgroundColor: `${ev.color}E0` }}
                          title={`${ev.title}${ev.endDate ? ` (${ev.date} → ${ev.endDate})` : ''}`}
                        >
                          {ev.title}
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Grid body with DnD */}
            <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={(e) => void handleDragEnd(e)}>
              <div className="grid grid-cols-[54px_repeat(7,minmax(0,1fr))] relative">
                {/* Time gutter */}
                <div>
                  {hours.map((h) => (
                    <div
                      key={h}
                      style={{ height: `${HOUR_HEIGHT}px` }}
                      className="pr-2 pt-0.5 text-right text-[10px] font-medium text-[#6C8879] tabular-nums"
                    >
                      {getHourLabel(h, settings.timeFormat)}
                    </div>
                  ))}
                </div>

                {/* Day Columns */}
                {weekKeys.map((dk) => {
                  const isTodayCol = dk === todayKey;
                  const dayEvents = (data?.events ?? []).filter(
                    (ev) => !ev.allDay && isEventOnDate(ev, dk)
                  );
                  return (
                    <div
                      key={dk}
                      className={`relative border-l border-white/[0.06] ${
                        isTodayCol ? 'bg-[var(--nap-accent)]/[0.055]' : ''
                      }`}
                    >
                      {hours.map((h) => (
                        <DroppableSlot
                          key={h}
                          dateKey={dk}
                          hour={h}
                          isTodayCol={isTodayCol}
                          onClick={() => openNewSlot(dk, h)}
                        />
                      ))}

                      {/* Current time glowing indicator line */}
                      {isTodayCol && currentLineTop >= 0 && currentLineTop <= hours.length * HOUR_HEIGHT && (
                        <div
                          className="pointer-events-none absolute left-0 right-0 z-20 flex items-center"
                          style={{ top: `${currentLineTop}px` }}
                        >
                          <span className="h-2.5 w-2.5 -ml-1 rounded-full bg-[#EFFFF3] shadow-[0_0_10px_var(--nap-accent-bright)]" />
                          <div className="h-[2px] flex-1 bg-gradient-to-r from-[#EFFFF3] to-[var(--nap-accent)] shadow-[0_0_8px_rgba(var(--nap-accent-rgb),0.85)]" />
                        </div>
                      )}

                      {/* Events */}
                      {dayEvents.map((ev) => {
                        const evStart = ev.startMinutes;
                        const evEnd = evStart + ev.durationMinutes;
                        const gridStart = startHour * 60;
                        const gridEnd = endHour * 60;
                        if (evEnd <= gridStart || evStart >= gridEnd) return null;
                        const clampedStart = Math.max(evStart, gridStart);
                        const clampedEnd = Math.min(evEnd, gridEnd);
                        const topPx = ((clampedStart - gridStart) / 60) * HOUR_HEIGHT;
                        const heightPx = ((clampedEnd - clampedStart) / 60) * HOUR_HEIGHT;
                        return (
                          <DraggableEventBlock
                            key={`${ev.id}_${dk}`}
                            event={ev}
                            dateKey={dk}
                            topPx={topPx}
                            heightPx={heightPx}
                            timeFormat={settings.timeFormat}
                            onClick={() => setEditing({ event: ev, isNew: false })}
                            onResizeEnd={async (newDur) => {
                              await db.calendarEvents.update(ev.id, {
                                durationMinutes: newDur,
                                updatedAt: new Date().toISOString(),
                              });
                              pushToast({ text: `Resized "${ev.title}" to ${newDur} min.`, variant: 'success' });
                            }}
                          />
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              <DragOverlay>
                {activeDrag && (
                  <div className="rounded-lg border border-[#EFFFF3] bg-[var(--nap-accent)]/85 px-2.5 py-1.5 text-xs font-bold text-[#061B12] shadow-[0_0_26px_rgba(var(--nap-accent-rgb),0.85)]">
                    {activeDrag.title}
                  </div>
                )}
              </DragOverlay>
            </DndContext>
          </div>
        </div>

        {/* Footer hint & expand hour range toggles matching reference video */}
        <div className="hidden md:flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] px-4 py-2 text-[11px] text-[var(--nap-text-secondary)]">
          <span>Click an empty spot to add a plan. Click a plan to change it. Drag it to move it.</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowEarlier((v) => !v)}
              className="inline-flex items-center gap-1 hover:text-[var(--nap-accent-bright)] cursor-pointer"
            >
              <ChevronUp className="h-3.5 w-3.5" />
              {showEarlier ? 'Hide earlier' : 'Earlier hours'}
            </button>
            <button
              type="button"
              onClick={() => setShowLater((v) => !v)}
              className="inline-flex items-center gap-1 hover:text-[var(--nap-accent-bright)] cursor-pointer"
            >
              <ChevronDown className="h-3.5 w-3.5" />
              {showLater ? 'Hide later' : 'Later hours'}
            </button>
          </div>
        </div>
      </section>

      {/* Bottom 2 Cards matching reference video: HABITS THIS WEEK | THE WEEK IN NUMBERS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <section className="nap-card p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="nap-card-label">
              <span className="nap-icon-badge">
                <RefreshCw className="h-3 w-3" />
              </span>
              Habits This Week
            </div>
            <span className="text-[11px] text-[var(--nap-text-secondary)] tabular-nums">
              {stats?.habitsDone ?? 0}/{stats?.habitsPossible ?? 0}
            </span>
          </div>

          {activeHabits.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 py-6 text-center text-xs text-[var(--nap-text-muted)]">
              No habits yet. Create habits in Today to track them across the week.
            </div>
          ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[#7B9788]">
                  <th className="text-left font-medium pb-2 pr-3">Habit</th>
                  {weekKeys.map((dk) => (
                    <th
                      key={dk}
                      className={`pb-2 px-1 text-center font-bold ${
                        dk === todayKey ? 'text-[var(--nap-accent-bright)]' : ''
                      }`}
                    >
                      {getDayShort(dk).slice(0, 1)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {activeHabits.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2 pr-3 font-medium text-[var(--nap-text-main)] truncate max-w-[180px]">
                      {h.title}
                    </td>
                    {weekKeys.map((dk) => {
                      const scheduled = isHabitScheduledOn(h, dk);
                      const done = data?.habitCompletions.some(
                        (c) => c.habitId === h.id && c.date === dk && c.completed
                      );
                      return (
                        <td key={dk} className="py-2 px-1 text-center">
                          <button
                            type="button"
                            disabled={!scheduled}
                            aria-label={`${h.title} on ${dk}`}
                            onClick={() => void toggleHabitCompletion(h.id, dk)}
                            className={`mx-auto flex h-5 w-5 items-center justify-center rounded-full border transition-all cursor-pointer disabled:opacity-20 ${
                              done
                                ? 'border-[var(--nap-accent-bright)] bg-[var(--nap-accent)] text-[var(--nap-accent-ink)] shadow-[0_0_8px_rgba(var(--nap-accent-rgb),0.55)]'
                                : dk === todayKey
                                  ? 'border-[var(--nap-accent-bright)]/60 hover:bg-[var(--nap-accent)]/15'
                                  : 'border-white/15 hover:border-[var(--nap-accent-bright)]/50'
                            }`}
                          >
                            {done && <Check className="h-3 w-3 stroke-[3]" />}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
        </section>

        <section className="nap-card p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="nap-card-label">
              <span className="nap-icon-badge">
                <TrendingUp className="h-3 w-3" />
              </span>
              The Week in Numbers
            </div>
            <span className="text-[11px] font-semibold text-[var(--nap-accent-bright)] tabular-nums">
              {stats?.completionRate ?? 0}% complete
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {[
              { label: 'Habits Done', value: `${stats?.habitsDone ?? 0}/${stats?.habitsPossible ?? 0}` },
              { label: 'Tasks Done', value: `${stats?.tasksDone ?? 0}/${stats?.tasksTotal ?? 0}` },
              { label: 'Events', value: String(stats?.eventsCount ?? 0) },
              { label: 'Focus Time', value: `${stats?.focusHours ?? 0}h` },
              { label: 'Movement', value: `${stats?.moveMinutes ?? 0}m` },
              { label: 'Avg Sleep', value: stats?.avgSleep ? `${stats.avgSleep}h` : '—' },
            ].map((item) => (
              <div
                key={item.label}
                className="nap-surface-well px-3 py-2.5"
              >
                <div className="font-display text-2xl font-bold text-[var(--nap-text-main)] tabular-nums leading-none">
                  {item.value}
                </div>
                <div className="mt-1 text-[10px] uppercase tracking-wider text-[var(--nap-text-muted)]">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {editing && (
        <EventPopover
          event={editing.event}
          isNew={editing.isNew}
          onSave={handleSaveEvent}
          onDelete={handleDeleteEvent}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
