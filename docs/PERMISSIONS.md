# Roles & Permissions — Mobile Implementation Guide (e-scooly)

> How authorization works in e-scooly and how to apply it in `mobile-scooly`.
> Reference: `front-scooly/src/shared/constants/permissions/` + `roles.ts`,
> `modules/auth/stores/auth.store.ts`, `modules/auth/components/guard/can.tsx`.
> Backend enforcement: Spatie Permission (`backend-scooly/Modules/User`).

---

## 1. How it works (important mental model)

There are **two layers**, and mobile only controls the first:

| Layer | Where | What it does |
|---|---|---|
| **Server** | Laravel + Spatie Permission | **Real enforcement.** Every protected route checks the user's permissions; violations return `403`. You cannot bypass this from the client — and must not try. |
| **Client** | Web (`PERMISSIONS` map + `Can` + `hasPermission`) / Mobile (to build) | **UX only.** Hides buttons, tabs, screens the user can't use anyway. Prevents dead-ends and confusing 403s. |

**Key fact:** the `/api/v1/user` response does **not** send a permission list. The web
*derives* permissions locally: `user.role.name` → `PERMISSIONS[role.name]` lookup.
Mobile does exactly the same — port the map, don't invent a new mechanism.

```
user.role.name  ──►  PERMISSIONS[role.name]  ──►  string[] of 'module.entity.action'
```

## 2. Roles

```ts
// src/shared/constants/roles.ts — port verbatim
export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  STUDENT: 'student',
  TEACHER: 'teacher',
  PARENT: 'parent',
  STAFF: 'staff',
} as const;
export type RoleName = (typeof ROLES)[keyof typeof ROLES];
```

Login accepts an optional `role` field to restrict sign-in to a role
(`auth.role_required` 401 if mismatched) — useful if mobile ever offers
role-specific entry points.

## 3. Permission string format

`module.entity.action` — grouped per module as constants objects:

```ts
// e.g. scheduling
export const CALENDAR_EVENTS_PERMISSIONS = {
  VIEW_ANY: 'scheduling.calendarEvents.viewAny',
  VIEW:      'scheduling.calendarEvents.view',
  CREATE:    'scheduling.calendarEvents.create',
  EDIT:      'scheduling.calendarEvents.edit',
  DELETE:    'scheduling.calendarEvents.delete',
} as const;
```

Action verbs: `viewAny` (list), `view` (single), `create`, `edit`, `delete`,
plus domain extras (`approve`, `publish`, `export`…). Full catalog lives in
`front-scooly/src/modules/*/constants/permissions/*.ts` and the role→list maps in
`front-scooly/src/shared/constants/permissions/{admin,teacher,student,parent,staff,super-admin}.ts`.

**For mobile v1 you do NOT need to port all ~200 permission constants.** Port only
the permissions of features you ship (chat, calendar, grades…), grouped per module
exactly like the web does.

## 4. Mobile implementation

### 4.1 Store the resolved permissions in the auth store

Same approach as the web zustand store — compute once on `setUser`:

```ts
// src/modules/Auth/stores/auth.store.ts
import PERMISSIONS from '@/shared/constants/permissions';

type AuthStore = {
  user: Auth | null;
  permissions: string[];
  status: AuthStatus;
  setUser: (user: Auth) => void;
  // ...
};

setUser: (user) => set({
  user,
  permissions: PERMISSIONS[user.role.name] ?? [],
}),
```

### 4.2 Permission constants (per module, lazy-port)

```ts
// src/modules/Scheduling/constants/permissions/scheduling-permission.ts
export const CALENDAR_EVENTS_PERMISSIONS = { /* port needed keys only */ } as const;
```

```ts
// src/shared/constants/permissions/index.ts
export const PERMISSIONS = {
  super_admin: SUPER_ADMIN_PERMISSIONS,
  admin: ADMIN_PERMISSIONS,
  // ...port role files progressively as features land
} as const;
```

### 4.3 Check helper (hook)

```ts
// src/modules/Auth/hooks/use-has-permission.ts
import { useAuthStore } from '../stores/auth.store';

/** Mirrors web `hasPermission`: string | string[] → any-of by default. */
export function useHasPermission(permission: string | string[]) {
  const permissions = useAuthStore((s) => s.permissions);
  const list = Array.isArray(permission) ? permission : [permission];
  return list.some((p) => permissions.includes(p));
}
```

### 4.4 Usage patterns in screens/components

```tsx
// Hide a button entirely
const canCreateEvent = useHasPermission(CALENDAR_EVENTS_PERMISSIONS.CREATE);
{canCreateEvent && <Button onPress={openForm}>+ New event</Button>}

// Disable with explanation (better UX than hiding for primary actions)
<Button disabled={!canDelete} onPress={...}>Delete</Button>

// Gate a whole tab/screen in the navigator
<Tab.Screen name="Admin" component={AdminStack}
  options={{ tabBarButton: canAccessAdmin ? undefined : () => null }} />

// Route-level guard component (equivalent of web <Can>)
function Can({ permission, children }: { permission: string | string[]; children: ReactNode }) {
  return useHasPermission(permission) ? <>{children}</> : null;
}
```

### 4.5 Rules

- **Never** fetch permissions from an endpoint that doesn't exist — the map is the source.
- **Never** treat a hidden UI as security — the backend still 403s; handle `403`
  responses gracefully (toast "you don't have access", don't crash).
- If a role isn't in `PERMISSIONS` (e.g. new backend role), `?? []` → everything hidden.
  Safer: log a warning in dev so missing roles are caught early.
- `super_admin` gets the full set (port `super-admin.ts` completely — it's the union
  of all module permissions).
- Parent/student roles are intentionally small — most admin surfaces simply won't
  render for them; that's correct, don't "fix" it.

## 5. Role-based (not permission) checks

Some UI decisions are role-shaped, not permission-shaped — use `user.role.name`
directly:

```ts
const isParent   = user?.role.name === ROLES.PARENT;
const isStudent  = user?.role.name === ROLES.STUDENT;
const isStaff    = [ROLES.ADMIN, ROLES.TEACHER, ROLES.STAFF].includes(user?.role.name);
```

Examples: parent app shows "my children" selector; student app shows own timetable;
staff app shows class lists. Prefer role checks for *navigation shape*, permission
checks for *actions*.

## 6. Where permissions apply per planned feature

| Feature | Module | Example permission |
|---|---|---|
| Calendar events CRUD | Scheduling | `scheduling.calendarEvents.create` |
| Timetable view | Scheduling | `scheduling.timeTables.viewAny` |
| Attendance | Scheduling | `scheduling.attendanceRecords.*` |
| Chat (all users) | Communication | none needed — membership-based |
| WhatsApp config | Communication | `communication.whatsappConfig.*` (admin only) |
| Grades/report cards | Academic | `academic.grades.view`, `academic.reportCards.view` |
| Fees/payments | Finance | `finance.payments.*`, `finance.studentFees.*` |

Membership-based features (chat conversations, own timetable, own grades) are NOT
permission-gated — the backend scopes them by participation/enrollment. Don't add
permission checks there.

## 7. Batch

Add to **Auth Batch 3** (auth store): port `ROLES`, `PERMISSIONS` index + the role
files for roles you support day one (likely `parent`, `student`, `teacher`, `admin`,
`staff`, `super_admin` — port all six files; they're just constant arrays).
Then each feature batch (Calendar C4, Chat M5…) ports only its own permission constants.
