export const CALENDAR_EVENT_TYPES = [
  'holiday',
  'exam',
  'meeting',
  'activity',
  'pedagogical',
  'academic',
] as const;
export type CalendarEventType = (typeof CALENDAR_EVENT_TYPES)[number];

export const CALENDAR_EVENT_AUDIENCES = ['all', 'students', 'teachers', 'parents', 'staff'] as const;
export type CalendarEventAudience = (typeof CALENDAR_EVENT_AUDIENCES)[number];

export interface CalendarEvent {
  id: number;
  /** `null` when the event is a global vacation shared across schools. */
  school_id: number | null;
  academic_session_id?: number | null;
  title: string;
  description: string | null;
  type: CalendarEventType;
  audience: CalendarEventAudience | null;
  start_date: string;
  end_date: string;
  is_all_day: boolean | null;
  is_school_closed: boolean | null;
  is_active: boolean | null;
  /** Hex color (`#rrggbb` / `#rgb`); `null` falls back to the type color. */
  color: string | null;
  metadata: Record<string, unknown> | null;
  global_event_id?: number | null;
  is_global?: boolean | null;
  is_overridden?: boolean | null;
  is_custom?: boolean | null;
  original_dates?: { start_date: string | null; end_date: string | null } | null;
  created_at?: string;
  updated_at?: string;
}

/** Item returned by `GET /calendar/feed`. */
export type CalendarFeedItem = CalendarEvent;

export interface CalendarFeedParams {
  school_id?: number;
  start_date?: string;
  end_date?: string;
  type?: CalendarEventType;
  audience?: CalendarEventAudience;
}
