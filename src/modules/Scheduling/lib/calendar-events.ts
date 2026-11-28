import type { CalendarEvent, CalendarEventType } from '../types/calendar-event.types';

/** Type colors — identical to the web app. */
export const CALENDAR_TYPE_COLORS: Record<CalendarEventType, string> = {
  holiday: '#16a34a',
  exam: '#dc2626',
  meeting: '#2563eb',
  activity: '#ea580c',
  pedagogical: '#7c3aed',
  academic: '#0891b2',
};

export const eventColor = (event: Pick<CalendarEvent, 'type' | 'color'>): string =>
  event.color ?? CALENDAR_TYPE_COLORS[event.type] ?? '#7c3aed';

export const toDateKey = (date: Date): string => {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/** First and last day of a month given a `YYYY-MM` or `YYYY-MM-DD` key. */
export const monthRange = (dateKey: string): { start: string; end: string } => {
  const [y, m] = dateKey.split('-').map(Number);
  const start = `${y}-${`${m}`.padStart(2, '0')}-01`;
  const lastDay = new Date(y, m, 0).getDate();
  const end = `${y}-${`${m}`.padStart(2, '0')}-${`${lastDay}`.padStart(2, '0')}`;
  return { start, end };
};

/** True when the event spans the given `YYYY-MM-DD` day (inclusive). */
export const eventCoversDay = (event: CalendarEvent, dayKey: string): boolean =>
  event.start_date <= dayKey && event.end_date >= dayKey;

/** Group events by the days they cover — for calendar day dots. */
export const eventsByDay = (
  events: CalendarEvent[],
  rangeStart: string,
  rangeEnd: string,
): Record<string, CalendarEvent[]> => {
  const map: Record<string, CalendarEvent[]> = {};
  for (const event of events) {
    const start = event.start_date > rangeStart ? event.start_date : rangeStart;
    const end = event.end_date < rangeEnd ? event.end_date : rangeEnd;
    let cursor = new Date(`${start}T00:00:00`);
    const last = new Date(`${end}T00:00:00`);
    while (cursor <= last) {
      const key = toDateKey(cursor);
      (map[key] ??= []).push(event);
      cursor = new Date(cursor);
      cursor.setDate(cursor.getDate() + 1);
    }
  }
  return map;
};
