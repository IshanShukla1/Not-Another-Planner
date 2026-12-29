import { addDays, format, nextDay, type Day } from 'date-fns';
import { fromDateKey, getTodayKey, toDateKey } from './dates';

export interface ParsedEntry {
  kind: 'event' | 'task' | 'note';
  title: string;
  date?: string; // YYYY-MM-DD
  startMinutes?: number; // 0..1439
  durationMinutes?: number;
  repeatDays?: number[]; // 0=Sun..6=Sat
}

const DAY_MAP: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

const MONTH_MAP: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function cleanTitle(raw: string): string {
  return raw
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s,.;:-]+|[\s,.;:-]+$/g, '')
    .trim();
}

export function parseQuickText(input: string, anchorDateKey: string = getTodayKey()): ParsedEntry {
  let working = input.trim();
  const anchor = fromDateKey(anchorDateKey);
  let date: string | undefined;
  let startMinutes: number | undefined;
  let durationMinutes: number | undefined;
  const repeatDays = new Set<number>();

  // 1. Duration ("for 45 min", "for 2h", "for 1.5 hours")
  const durMatch = working.match(/\bfor\s+(\d+(?:\.\d+)?)\s*(min|mins|minute|minutes|h|hr|hrs|hour|hours)\b/i);
  if (durMatch) {
    const val = parseFloat(durMatch[1]);
    const unit = durMatch[2].toLowerCase();
    durationMinutes = unit.startsWith('h') ? Math.round(val * 60) : Math.round(val);
    working = working.replace(durMatch[0], ' ');
  }

  // 2. Recurrence ("every day", "daily", "every mon wed fri", "every weekday")
  if (/\b(every\s*day|daily)\b/i.test(working)) {
    [0, 1, 2, 3, 4, 5, 6].forEach((d) => repeatDays.add(d));
    working = working.replace(/\b(every\s*day|daily)\b/i, ' ');
    date = anchorDateKey;
  } else if (/\b(every\s+weekday|weekdays)\b/i.test(working)) {
    [1, 2, 3, 4, 5].forEach((d) => repeatDays.add(d));
    working = working.replace(/\b(every\s+weekday|weekdays)\b/i, ' ');
    date = anchorDateKey;
  } else {
    const everyDaysMatch = working.match(
      /\bevery\s+((?:(?:sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)(?:day)?[\s,/]*(?:and\s+)?)+)/i
    );
    if (everyDaysMatch) {
      const tokens = everyDaysMatch[1].toLowerCase().match(/sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat/g);
      if (tokens) {
        tokens.forEach((t) => {
          const code = DAY_MAP[t];
          if (code !== undefined) repeatDays.add(code);
        });
      }
      working = working.replace(everyDaysMatch[0], ' ');
      date = anchorDateKey;
    }
  }

  // 3. Explicit month/day ("jan 20", "dec 25")
  const monthDayMatch = working.match(
    /\b(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december)\s+(\d{1,2})\b/i
  );
  if (monthDayMatch && repeatDays.size === 0) {
    const month = MONTH_MAP[monthDayMatch[1].toLowerCase()];
    const day = Number(monthDayMatch[2]);
    let targetYear = anchor.getFullYear();
    const candidate = new Date(targetYear, month, day, 12, 0, 0);
    if (candidate.getTime() < anchor.getTime() - 24 * 60 * 60 * 1000) {
      targetYear += 1;
    }
    date = format(new Date(targetYear, month, day, 12, 0, 0), 'yyyy-MM-dd');
    working = working.replace(monthDayMatch[0], ' ');
  }

  // 4. Relative day ("today", "tomorrow", "mon", "tue", ...)
  if (!date) {
    if (/\btoday\b/i.test(working)) {
      date = anchorDateKey;
      working = working.replace(/\btoday\b/i, ' ');
    } else if (/\btomorrow\b|\btmrw\b/i.test(working)) {
      date = toDateKey(addDays(anchor, 1));
      working = working.replace(/\btomorrow\b|\btmrw\b/i, ' ');
    } else {
      const dayMatch = working.match(
        /\b(sun|sunday|mon|monday|tue|tues|tuesday|wed|wednesday|thu|thur|thurs|thursday|fri|friday|sat|saturday)\b/i
      );
      if (dayMatch) {
        const targetDow = DAY_MAP[dayMatch[1].toLowerCase()] as Day;
        const resolved = anchor.getDay() === targetDow ? anchor : nextDay(anchor, targetDow);
        date = toDateKey(resolved);
        working = working.replace(dayMatch[0], ' ');
      }
    }
  }

  // 5. Time ("4pm", "7:30am", "14:00", "at 9am", "noon")
  if (/\bnoon\b/i.test(working)) {
    startMinutes = 12 * 60;
    working = working.replace(/\b(?:at\s+)?noon\b/i, ' ');
  } else {
    const time12 = working.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
    const time24 = working.match(/\b(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/);
    if (time12) {
      let h = Number(time12[1]);
      const m = Number(time12[2] || '0');
      const meridiem = time12[3].toLowerCase();
      if (meridiem === 'pm' && h < 12) h += 12;
      if (meridiem === 'am' && h === 12) h = 0;
      startMinutes = h * 60 + m;
      working = working.replace(time12[0], ' ');
    } else if (time24) {
      startMinutes = Number(time24[1]) * 60 + Number(time24[2]);
      working = working.replace(time24[0], ' ');
    }
  }

  const title = cleanTitle(working) || input.trim();
  const formattedTitle = title.charAt(0).toUpperCase() + title.slice(1);

  if (startMinutes !== undefined || repeatDays.size > 0 || (date && monthDayMatch)) {
    return {
      kind: 'event',
      title: formattedTitle,
      date: date || anchorDateKey,
      startMinutes: startMinutes ?? 9 * 60,
      durationMinutes: durationMinutes ?? 60,
      repeatDays: Array.from(repeatDays).sort((a, b) => a - b),
    };
  }

  if (/^(note:|idea:|remember:)/i.test(input.trim())) {
    return {
      kind: 'note',
      title: cleanTitle(input.replace(/^(note:|idea:|remember:)/i, '')),
    };
  }

  return {
    kind: 'task',
    title: formattedTitle,
    date,
  };
}
