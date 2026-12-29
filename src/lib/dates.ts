import {
  addDays,
  differenceInCalendarDays,
  endOfWeek,
  format,
  isSameDay,
  parseISO,
  startOfWeek,
  startOfYear,
  endOfYear,
  eachDayOfInterval,
} from 'date-fns';
import type { DateFormat, TimeFormat, WeekStart } from '../types/models';

export function toDateKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function fromDateKey(dateKey: string): Date {
  return parseISO(`${dateKey}T12:00:00`);
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  return toDateKey(addDays(fromDateKey(dateKey), deltaDays));
}

export function getDayOfWeek(dateKey: string): number {
  return fromDateKey(dateKey).getDay(); // 0=Sun..6=Sat
}

export function getWeekDates(anchorKey: string, weekStart: WeekStart = 1): string[] {
  const anchor = fromDateKey(anchorKey);
  const start = startOfWeek(anchor, { weekStartsOn: weekStart });
  const end = endOfWeek(anchor, { weekStartsOn: weekStart });
  return eachDayOfInterval({ start, end }).map(toDateKey);
}

export function getLastNDays(anchorKey: string, n: number): string[] {
  const days: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    days.push(shiftDateKey(anchorKey, -i));
  }
  return days;
}

export function getYearDays(year: number): string[] {
  const start = startOfYear(new Date(year, 0, 1, 12, 0, 0));
  const end = endOfYear(new Date(year, 0, 1, 12, 0, 0));
  return eachDayOfInterval({ start, end }).map(toDateKey);
}

export function formatMinutes(totalMinutes: number, timeFormat: TimeFormat = '12h'): string {
  const clamped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  if (timeFormat === '24h') {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const suffix = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${h12}${suffix}` : `${h12}:${String(m).padStart(2, '0')}${suffix}`;
}

export function formatMinutesInput(totalMinutes: number): string {
  const clamped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseTimeInput(value: string): number {
  const [hStr, mStr] = value.split(':');
  const h = Math.max(0, Math.min(23, Number(hStr) || 0));
  const m = Math.max(0, Math.min(59, Number(mStr) || 0));
  return h * 60 + m;
}

export function formatTimeString(hhmm: string, timeFormat: TimeFormat = '12h'): string {
  return formatMinutes(parseTimeInput(hhmm), timeFormat);
}

export function formatDurationLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function formatDisplayDate(dateKey: string, dateFormat: DateFormat = 'MMM d, yyyy'): string {
  return format(fromDateKey(dateKey), dateFormat);
}

export function formatClock(date: Date, timeFormat: TimeFormat = '12h'): string {
  return format(date, timeFormat === '24h' ? 'HH:mm' : 'h:mmaaa').toLowerCase();
}

export function getGreeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return 'Good morning.';
  if (h < 17) return 'Good afternoon.';
  return 'Good evening.';
}

export function daysUntilYear(targetYear: number, fromKey: string = getTodayKey()): number {
  const from = fromDateKey(fromKey);
  const target = new Date(targetYear, 0, 1, 12, 0, 0);
  return differenceInCalendarDays(target, from);
}

export function isTodayKey(dateKey: string): boolean {
  return isSameDay(fromDateKey(dateKey), new Date());
}

export function formatWeekRange(weekKeys: string[]): string {
  if (weekKeys.length === 0) return '';
  const start = fromDateKey(weekKeys[0]);
  const end = fromDateKey(weekKeys[weekKeys.length - 1]);
  if (start.getMonth() === end.getMonth()) {
    return `${format(start, 'MMM d').toUpperCase()} – ${format(end, 'd')}`;
  }
  return `${format(start, 'MMM d').toUpperCase()} – ${format(end, 'MMM d').toUpperCase()}`;
}

export function getDayLetter(dateKey: string): string {
  return format(fromDateKey(dateKey), 'EEEEE'); // M, T, W, T, F, S, S
}

export function getDayShort(dateKey: string): string {
  return format(fromDateKey(dateKey), 'EEE').toUpperCase();
}

export function getDayNumber(dateKey: string): string {
  return format(fromDateKey(dateKey), 'd');
}

export function getHourLabel(hour: number, timeFormat: TimeFormat = '12h'): string {
  if (timeFormat === '24h') return `${String(hour).padStart(2, '0')}:00`;
  if (hour === 0) return '12am';
  if (hour === 12) return '12pm';
  return hour < 12 ? `${hour}am` : `${hour - 12}pm`;
}
