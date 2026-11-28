import { useQuery } from '@tanstack/react-query';
import { calendarEventRepository } from '../repositories/calendar-event-repository';
import { QUERY_CALENDAR_VACATIONS_KEY } from '../constants/query.constant';
import type { CalendarFeedParams } from '../types/calendar-event.types';

export function useCalendarVacations(params?: CalendarFeedParams) {
  return useQuery({
    queryKey: [QUERY_CALENDAR_VACATIONS_KEY, params],
    queryFn: () => calendarEventRepository.vacations(params),
  });
}
