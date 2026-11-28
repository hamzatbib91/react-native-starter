import apiClient from '@/shared/config/api-client';
import { SCHEDULING_ENDPOINTS } from '../constants/api-routes.constant';
import type { CalendarEvent, CalendarFeedParams } from '../types/calendar-event.types';

const withId = (endpoint: string, id: number | string): string =>
  endpoint.replace('{id}', String(id));

export class CalendarEventRepository {
  /** Unified calendar feed: global vacations merged with school overrides and custom events. */
  async feed(params?: CalendarFeedParams): Promise<CalendarEvent[]> {
    const response = await apiClient.get<{ data: CalendarEvent[] }>(
      SCHEDULING_ENDPOINTS.CALENDAR_EVENT.FEED,
      { params },
    );
    return response.data.data;
  }

  /** Vacations and official holidays only. */
  async vacations(params?: CalendarFeedParams): Promise<CalendarEvent[]> {
    const response = await apiClient.get<{ data: CalendarEvent[] }>(
      SCHEDULING_ENDPOINTS.CALENDAR_EVENT.VACATIONS,
      { params },
    );
    return response.data.data;
  }

  async show(id: number | string): Promise<CalendarEvent> {
    const response = await apiClient.get<{ data: CalendarEvent }>(
      withId(SCHEDULING_ENDPOINTS.CALENDAR_EVENT.SHOW, id),
    );
    return response.data.data;
  }
}

export const calendarEventRepository = new CalendarEventRepository();
