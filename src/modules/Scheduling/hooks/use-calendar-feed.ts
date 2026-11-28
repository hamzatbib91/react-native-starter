import { useQuery } from '@tanstack/react-query';
import { calendarEventRepository } from '../repositories/calendar-event-repository';
import { QUERY_CALENDAR_FEED_KEY } from '../constants/query.constant';
import type { CalendarFeedParams } from '../types/calendar-event.types';

export function useCalendarFeed(params?: CalendarFeedParams) {
  return useQuery({
    queryKey: [QUERY_CALENDAR_FEED_KEY, params],
    queryFn: () => calendarEventRepository.feed(params),
  });
}
