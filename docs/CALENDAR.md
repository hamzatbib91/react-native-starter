# Calendar — Mobile Implementation Guide (e-scooly)

> Reference doc for building the school calendar in `mobile-scooly`.
> Web reference: `front-scooly/src/modules/scheduling` + `shared/components/event-calendar`.
> Backend: `backend-scooly/Modules/Scheduling` (`calendar/*` routes, `CalendarEventController`).

---

## 1. Module name

**Use `src/modules/Scheduling/`** (PascalCase, mirrors the backend `Modules/Scheduling` and
the web `src/modules/scheduling`).

The calendar is one feature inside Scheduling — timetable, attendance and absence
justifications will land in the same module later. Inside it, calendar code is grouped
by sub-feature folders where needed:

```
src/modules/Scheduling/
├── components/calendar/          # calendar-specific UI (grid, event chip, filters)
├── constants/
│   ├── api-routes.constant.ts     # SCHEDULING_ENDPOINTS (extend per feature)
│   └── query.constant.ts          # QUERY_CALENDAR_* keys
├── hooks/
│   ├── use-calendar-feed.ts
│   ├── use-calendar-vacations.ts
│   └── use-calendar-event-mutations.ts
├── lib/
│   └── calendar-events.ts         # type→color map, date helpers, feed→UI item mapping
├── locales/{en,fr,ar}.json        # `scheduling.calendar.*` keys
├── repositories/
│   └── calendar-event-repository.ts
├── schemas/                       # event create/edit form schemas (zod)
├── screens/
│   ├── calendar-screen.tsx        # month/week/agenda calendar
│   └── calendar-event-screen.tsx  # event detail + create/edit form
└── types/
    ├── calendar-event.types.ts    # port from web
    └── navigation.type.ts
```

> Alternative: a standalone `src/modules/Calendar/` is acceptable **only** if Scheduling
> will never host timetable/attendance on mobile. Parity with web+backend argues for
> `Scheduling`.

---

## 2. Backend API contract (`/api/v1/calendar/*`)

All endpoints are Bearer-JWT authenticated and return `{ data: ... }`.

| Endpoint | Method | Purpose |
|---|---|---|
| `calendar/feed` | GET | **Unified feed** — global vacations + school overrides + school events, merged & deduplicated. Use this for the calendar UI. Params: `start_date`, `end_date`, `type?`, `audience?`, `school_id?` |
| `calendar/vacations` | GET | Vacations/official holidays only |
| `calendar/events` | GET/POST | Paginated event list / create event |
| `calendar/events/{id}` | GET/PUT/DELETE | Show / update / delete event |
| `calendar/events/{id}/override` | POST | Personalize a global vacation for this school |
| `calendar/events/{id}/toggle-status` | POST | Enable/disable a global vacation for this school |
| `calendar/events/{id}/revert-override` | DELETE | Revert override → takes the **global** event id |

Related (timetable, same module): `time-tables` apiResource, `timetables/feed.ics`
(ICS subscription feed), `timetables/teacher-hours`, `attendance-records`,
`absence-justifications`, `rooms`, `timetable-batches`.

### Feed params & response

```
GET /api/v1/calendar/feed?start_date=2026-11-01&end_date=2026-11-30&type=exam&audience=all
```

`CalendarFeedItem` (= `CalendarEvent`):

```ts
{
  id: number;
  school_id: number | null;          // null = global vacation
  title: string;
  description: string | null;
  type: 'holiday' | 'exam' | 'meeting' | 'activity' | 'pedagogical' | 'academic';
  audience: 'all' | 'students' | 'teachers' | 'parents' | 'staff' | null;
  start_date: string;                // YYYY-MM-DD
  end_date: string;                  // YYYY-MM-DD (may equal start_date)
  is_all_day: boolean | null;
  is_school_closed: boolean | null;  // holiday ⇒ school closed
  is_active: boolean | null;
  color: string | null;              // #rrggbb override; null → use type color
  // unified-feed flags:
  is_global?: boolean; is_overridden?: boolean; is_custom?: boolean;
  global_event_id?: number | null;
  original_dates?: { start_date; end_date } | null;
}
```

### Type colors (keep identical to web)

```ts
const CALENDAR_TYPE_COLORS = {
  holiday:     '#16a34a',  // green
  exam:        '#dc2626',  // red
  meeting:     '#2563eb',  // blue
  activity:    '#ea580c',  // orange
  pedagogical: '#7c3aed',  // violet (brand)
  academic:    '#0891b2',  // cyan
};
```

Extra swatches for custom events: `#db2777 #0d9488 #4f46e5 #65a30d`.

### Mutations invalidate 3 query keys

After any create/update/delete/override/toggle/revert: invalidate
`['calendar-events']`, `['calendar-feed']`, `['calendar-vacations']`.

---

## 3. Mobile UI approach

The web uses a custom `event-calendar` (FullCalendar-based) — **not portable to RN**.
Pick one:

| Option | Package | Notes |
|---|---|---|
| **Recommended** | `@howljs/calendar-kit` | Modern agenda + timeline + calendar views, good RN 0.79 support, custom event rendering |
| Simple | `react-native-calendars` | `Calendar` + `Agenda` components, very popular, less flexible for week/time-grid |
| Custom | — | Month grid is easy (~100 lines); week/time-grid is a lot of work — avoid unless design demands it |

Suggested screens (v1):

1. **CalendarScreen** — month view + agenda list below/behind; type chips filter
   (`holiday/exam/meeting/...`); pull-to-refresh.
2. **EventDetailSheet** — bottom sheet (use `@rn-primitives/dialog` already in deps):
   title, dates, type badge (color dot), description, "school closed" banner.
3. **EventFormScreen** (optional v1.1) — create/edit custom events (audience admins only).

Data flow per project conventions: `calendar-event-repository.ts` (axios calls) →
`use-calendar-feed.ts` (react-query, params = visible month range) → thin screen.

Fetch strategy: query `feed` with `start_date`/`end_date` = currently visible month;
update on month change (like the web's `onRangeChange`).

---

## 4. Batches

| Batch | Scope | Done when |
|---|---|---|
| C1 | Module skeleton: `Scheduling/` folders, constants, types port, repository (`feed`, `vacations`, `index`, `show`) | `use-calendar-feed` returns real events on device |
| C2 | CalendarScreen: month grid + type filter chips + event list | Month renders events with correct type colors |
| C3 | Event detail bottom sheet + vacations shortcut | Tap event → details; holidays show "closed" banner |
| C4 | Mutations: create/edit/delete event + override/toggle/revert for admins | Admin can manage events; invalidations work |
| C5 | i18n (`scheduling.calendar.*` en/fr/ar), loading/error/empty states, RTL check | All strings translated, ar layout OK |

Depends on: **Auth batches 1–3** (needs working Bearer token + `X-current-school-id` header
for school scoping — remember the web sends `X-current-school-id`; the mobile client must
do the same once school selection exists).
