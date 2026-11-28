export const SCHEDULING_ENDPOINTS = {
  CALENDAR_EVENT: {
    FEED: '/api/v1/calendar/feed',
    VACATIONS: '/api/v1/calendar/vacations',
    EVENTS: '/api/v1/calendar/events',
    SHOW: '/api/v1/calendar/events/{id}',
    OVERRIDE: '/api/v1/calendar/events/{id}/override',
    TOGGLE_STATUS: '/api/v1/calendar/events/{id}/toggle-status',
    REVERT_OVERRIDE: '/api/v1/calendar/events/{id}/revert-override',
  },
};
