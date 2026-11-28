# Authentication Implementation — e-scooly Mobile (React Native)

> Goal: implement the full authentication flow in `mobile-scooly`, aligned with the
> session model of the Laravel backend (`backend-scooly`) and mirroring the architecture
> of the web app (`front-scooly`).

---

## 0. Implementation batches (recommended order)

Each batch is independently shippable and testable. Do them in order — later batches
depend on earlier ones.

| Batch | Scope | Depends on | Verification |
|---|---|---|---|
| **0** | Backend: expose refresh token to mobile clients | — | curl login/refresh with `X-Client: mobile` returns `refresh_token` in body |
| **1** | Foundation: deps, storage, config, types | — | `npm run ios` builds; keychain write/read works |
| **2** | Session layer: session lib + axios interceptor | B1 (+B0) | expired access token → silent refresh, request retried |
| **3** | Auth store + navigation gating | B2 | kill/reopen app → silent refresh → lands in app |
| **4** | Login UX: queries + login form wiring | B3 | full loghttps://cdn.dribbble.com/userupload/32949990/file/original-914281db655e62cacb0fea143e964cd3.png?resize=752x&vertical=centerin/logout cycle on device |
| **5** | Polish: forgot password, i18n, security pass | B4 | test checklist in §7 green |

### Batch 0 — Backend: mobile refresh-token transport (REQUIRED)

Without this, the app cannot keep a session alive past the ~15 min access-token expiry.

Files to change in `backend-scooly`:

- `Modules/Auth/app/Services/AuthService.php` — `login()`: when the request carries
  `X-Client: mobile`, include the raw refresh token in the response `data` (keep the cookie
  too — web behavior unchanged). `refresh()`: accept `refresh_token` from the request body
  as an alternative to the cookie and return the rotated raw token in `data`.
  `logout()`: accept body refresh token as fallback for family revocation.
- `Modules/Auth/app/Http/Controllers/AuthController.php` — pass the client header through
  (or read it in the service).
- `Modules/Auth/tests/` — Pest tests: login returns `refresh_token` for mobile client,
  refresh rotates it, reuse after grace revokes the family, logout revokes.
- Run `vendor/bin/pint --dirty` after edits.

**Done when:** `curl -X POST /api/v1/login -H 'X-Client: mobile' -d '{...}'` → JSON contains
`data.refresh_token`, and `POST /api/v1/refresh` with `{"refresh_token": "..."}` returns a
new access token.

### Batch 1 — Foundation (no behavior change yet)

1. `npm install zustand react-native-keychain` (+ `cd ios && pod install`).
2. `src/shared/lib/secure-storage.ts` — Keychain adapter (§4 Step 1).
3. `src/shared/constants/index.ts` — wire `BACKEND_API_URL`/`MODE_ENV` from `.env`
   (`react-native-config` or manual); keep storage keys.
4. `src/modules/Auth/constants/api-routes.constant.ts` — correct endpoints to
   `/api/v1/{login,logout,refresh,user,forgot-password,reset-password,update-password,email/resend}`
   (current `/api/login` etc. are wrong — backend prefix is `api/v1`, verified in
   `Modules/Auth/app/Providers/RouteServiceProvider.php`).
5. `src/modules/Auth/types/auth.types.ts` — replace the old medical-system types
   (`first_name`, `roles[]`, `permissions[]`, `profile_photo_url`…) with the real backend
   shape: port `Auth`/`AuthResponse`/`Role` from
   `front-scooly/src/modules/auth/types/auth.types.ts`, add optional `refresh_token`.
6. `src/modules/Auth/schemas/auth.schema.ts` — port login + forgot/reset/update-password
   schemas from the web (login schema already exists in `login.schema.ts`).

**Done when:** app compiles; a scratch screen can `secureStorage.set/get` a token.

### Batch 2 — Session layer (the core fix)

1. `src/modules/Auth/lib/session.ts` — `applyAuthResponse`, `clearSession`,
   `refreshSession` single-flight using bare axios against `/api/v1/refresh` with
   `{ refresh_token }` in the body (see §4 Step 3).
2. Rewrite `src/shared/config/api-client.ts`:
   - request interceptor: read access token from **Keychain** (not AsyncStorage);
     send `X-Client: mobile` on every request;
   - response interceptor: `401` → `refreshSession()` once → replay request;
     refresh failure → `clearSession()` + notify auth store (do NOT navigate here);
   - keep 422 denormalization + FormData upload conversion;
   - remove the `401 → wipe tokens` logic and per-request error toasts on 401/422.
3. Extend `src/modules/Auth/repositories/auth-repository.ts` (existing file — keep its
   class pattern): add `refresh()`, `me()`, `forgotPassword()`, `resetPassword()`,
   `updatePassword()`, `resendEmail()` returning `response.data.data`.

**Done when:** wait 15 min (or tamper the stored JWT), make an API call → token silently
refreshes, request succeeds, Keychain holds the rotated refresh token. Two simultaneous
expired calls produce exactly one `/refresh` request.

### Batch 3 — Auth store + navigation gating

1. `src/modules/Auth/stores/auth.store.ts` — zustand: `user`, `status`
   (`unknown | authenticated | unauthenticated`), `isImpersonating`; persist `user` only.
2. `src/modules/RootNavigator.tsx` — bootstrap: on mount try `refreshSession()` →
   `authRepository.me()` → `status`; render Splash / AuthStack / AppStack accordingly.
3. `src/modules/Auth/navigation.tsx` — keep `AuthStack`, add `ForgotPassword` screen
   when Batch 5 lands.
4. Create a minimal `AppStack` (placeholder home screen) so authenticated users have
   somewhere to land — replace with the real app structure later.

**Done when:** fresh install → login screen; login → home; kill app, reopen → straight to
home (refresh path); corrupt stored token → back to login.

### Batch 4 — Login UX

1. `src/modules/Auth/hooks/` — react-query hooks per project convention (logic in hooks):
   `use-login.ts`, `use-logout.ts`, `use-me.ts`, `use-forgot-password.ts`,
   `use-reset-password.ts`, `use-update-password.ts`, each calling
   `auth-repository` methods. Query keys in `constants/query.constant.ts`.
2. Rewrite `login-form.tsx` `onSubmit` → `useLogin().mutate()` (form stays a thin UI
   component per project rules):
   - success → `applyAuthResponse` + `setStatus('authenticated')` (navigator switches
     automatically — remove imperative `navigation.navigate`);
   - `422` → map `errors` onto fields (already partially implemented — the shape is
     `{ field: [msg] }` flattened by `formatErrorApi`);
   - `401` → generic invalid-credentials toast/inline error;
   - `429` → throttle message (web passes `retryAfter`; surface it if easy).
3. Remove the dead `rememberMe`/"Create account" UI or wire them — registration is closed
   on the backend (`register` route is disabled), so **remove the Create account link**.
4. `useAuth` hook — delete or reduce to a thin re-export of the store; all consumers
   migrate to `useAuthStore`.

**Done when:** full login/logout cycle on a real device; wrong password shows inline
toast; 6 rapid attempts → throttle message.

### Batch 5 — Polish & hardening

1. Forgot/reset password screens (endpoints already in Batch 1 constants).
2. i18n keys for all new strings (`src/modules/Auth/locales/{en,fr,ar}.json` —
   note: `locales/index.ts` currently only lists en/fr, check ar exists).
3. Security pass from §5 checklist: `__DEV__` guard on logs, HTTPS-only prod config,
   no token in error payloads.
4. Run §7 test checklist end-to-end.

---

## 1. Context: how auth works on the backend & web

### 1.1 Backend session contract (`backend-scooly` — `Modules/Auth`)

| Endpoint | Method | Auth | Notes |
|---|---|---|---|
| `/api/v1/login` | POST | public, throttled | Body: `{ email, password, role? }` → `{ data: { access_token, token_type, expires_in, user, is_impersonating } }` + **httpOnly refresh cookie** |
| `/api/v1/refresh` | POST | refresh cookie | Rotates the refresh token (same family), returns a new access JWT. **Fallback:** a *still-valid* Bearer access token can refresh once and receives a refresh family in return. |
| `/api/v1/logout` | POST | cookie or Bearer | Revokes the whole refresh family, clears the cookie |
| `/api/v1/user` | GET | Bearer JWT | Current user (with `staff`, `student`, `guardian` relations) |
| `/api/v1/forgot-password` | POST | public, throttled | `{ email }` |
| `/api/v1/reset-password` | POST | public, throttled | `{ token, email, password, password_confirmation }` |
| `/api/v1/update-password` | PUT | Bearer JWT | `{ old_password, password, password_confirmation }` — password: 8–100 chars, upper + lower + digit |
| `/api/v1/email/resend` | POST | Bearer JWT, throttled | Resend verification link |
| `/api/v1/verify-email/{user}/{hash}` | GET | signed URL | Email verification |
| `/api/v1/impersonate/{user}` | POST | Bearer JWT (admin) | Returns JWT for target user |
| `/api/v1/impersonate/leave` | POST | Bearer JWT | Swaps back to admin token |

**Key facts:**

- Access token = short-lived JWT (~15 min), sent as `Authorization: Bearer <token>`.
- Refresh token = opaque, rotated on every `/refresh`, lifetime ~14 days, transported **only in an httpOnly cookie**.
- Refresh-token reuse after the grace window revokes the whole family (theft detection).
- Responses are wrapped: `{ data: ... }` (flugg/responder). Validation errors are `422` with `errors` keyed by field.
- `401` = session problem, `403` on `/user` = account problem, `429` = throttled (`Retry-After` header).

### 1.2 Web reference implementation (`front-scooly`)

The web app structure to mirror:

```
src/modules/auth/
├── api/auth.api.ts                  # AuthApi class — thin axios calls
├── constants/api-routes.constant.ts # AUTH_ENDPOINTS
├── constants/query.constant.ts      # QUERY_AUTH_KEY
├── lib/session.ts                   # applyAuthResponse / clearSession / refreshSession (single-flight + lock)
├── queries/auth.query.ts            # useLoginMutation, useMeQuery, useLogoutMutation...
├── schemas/auth.schema.ts           # zod schemas (login, forgot/reset/update password)
├── stores/auth.store.ts             # zustand persisted store: user, permissions, isImpersonating
└── types/auth.types.ts              # Auth, AuthResponse, Role...
```

The web axios client (`src/shared/lib/client.ts`) implements: *(reference for logic only —
do NOT copy the web folder layout; mobile uses `repositories/`, `hooks/`, PascalCase `Auth`)*

1. **Request interceptor:** attach `Bearer` token + `Accept-Language` + `X-current-school-id`, auto-convert file uploads to `FormData`.
2. **Response interceptor — silent refresh:** on `401` (except auth-form endpoints), call `/refresh` **once**, replay the original request with the new token. Only a failed refresh ends the session.
3. **Single-flight refresh:** concurrent 401s share one in-flight refresh promise (on web also cross-tab via Web Locks — not needed on mobile).
4. `422` errors are denormalized (`formatErrorApi`) for form display.

---

## 2. ⚠️ THE key decision: refresh token transport on mobile

**This is the question to resolve BEFORE writing code.** The refresh token only exists as an
httpOnly cookie. React Native is not a browser:

- RN has no reliable, persistent cookie jar across platforms/restarts (iOS `NSHTTPCookieStorage` sometimes works, Android mostly does not).
- `withCredentials: true` is meaningless in RN axios.

### Option A — Backend returns the refresh token in the body for mobile clients (RECOMMENDED)

Ask the backend for a small change: when the request carries a header like `X-Client: mobile`
(or a `device_name` field in the login body, Sanctum-style), then:

- `POST /login` response includes `refresh_token` (raw, opaque) in the JSON body in addition to setting the cookie.
- `POST /refresh` accepts `{ refresh_token }` in the body as an alternative to the cookie.
- `POST /logout` accepts the body token too.

Backend touchpoints: `Modules/Auth/Services/AuthService::login()/refresh()/logout()` and
`RefreshTokenService`. Rotation logic is unchanged — only the transport changes.

**Why:** secure storage, reliable rotation, theft detection keeps working, no cookie hacks.

### Option B — Rely on the cookie as-is

RN's networking layer does persist some cookies on iOS but it is flaky, impossible to inspect,
and breaks on Android. **Not recommended** for production.

### Option C — Bearer fallback only

A still-valid access JWT can refresh once. Once it expires (~15 min), the user must log in
again. **Not viable** for a mobile app.

> **➡️ Action item for the user/backend: confirm Option A and implement the backend change
> first (or in parallel). The mobile implementation below assumes Option A.**

---

## 3. Target architecture in `mobile-scooly`

### 3.1 Current state (what already exists)

```
src/modules/Auth/            (note: capital A — align to lowercase `auth` like the web)
├── components/login-form.tsx
├── constants/api-routes.constant.ts    # partial AUTH_ENDPOINTS
├── constants/auth-route-name.ts
├── constants/query.constant.ts
├── hooks/use-auth.ts                   # ⚠️ stores access token AS refresh token — wrong
├── repositories/auth-repository.ts     # thin API class — keep concept, align naming to web ("api")
├── schemas/login.schema.ts
├── screens/login-screen.tsx
└── types/auth.types.ts                 # ⚠️ incomplete vs web types
src/shared/config/api-client.ts         # ⚠️ wipes tokens on ANY 401 instead of refreshing
src/modules/RootNavigator.tsx           # ⚠️ no auth gating — always shows AuthStack
```

**Problems to fix:**

1. `use-auth.ts` stores `access_token` into `REFRESH_TOKEN` — they are different credentials.
2. No refresh flow at all: the interceptor logs the user out on the first expired token (~15 min).
3. Tokens in `AsyncStorage` — plaintext. Must move to secure storage.
4. No global auth state (zustand), no navigation gating, hardcoded `BACKEND_API_URL`.

### 3.2 Target structure — MUST follow the project's own conventions

**Do NOT copy the web app's layout.** The mobile app has its own architecture —
feature modules with `PascalCase` names and logic in repositories/hooks (see project README).
All new code goes inside the existing `src/modules/Auth/` module; only genuinely
cross-cutting pieces (HTTP client, secure storage) go in `src/shared/`.

```
src/
├── modules/
│   ├── Auth/                              # PascalCase module — KEEP AS IS (do not rename to `auth`)
│   │   ├── components/
│   │   │   └── login-form.tsx             # exists — rewire to the new hooks (thin UI only)
│   │   ├── constants/
│   │   │   ├── api-routes.constant.ts     # fix to /api/v1/* endpoints
│   │   │   ├── auth-route-name.ts         # exists
│   │   │   └── query.constant.ts          # exists
│   │   ├── hooks/
│   │   │   ├── use-auth.ts                # slim down → expose store-backed session helpers
│   │   │   ├── use-login.ts               # react-query mutation for login
│   │   │   ├── use-logout.ts              # react-query mutation for logout
│   │   │   ├── use-me.ts                  # react-query query for current user
│   │   │   └── use-forgot-password.ts     # forgot/reset password mutations
│   │   ├── lib/
│   │   │   └── session.ts                 # applyAuthResponse / clearSession / refreshSession
│   │   ├── locales/                       # en/fr json — exists (add keys, add ar.json if missing)
│   │   ├── repositories/
│   │   │   └── auth-repository.ts         # EXISTS — extend with refresh/me/forgot/reset; keep pattern
│   │   ├── schemas/
│   │   │   ├── login.schema.ts            # exists — keep
│   │   │   └── auth.schema.ts             # forgot/reset/update-password schemas (zod)
│   │   ├── screens/
│   │   │   ├── login-screen.tsx           # exists — keep
│   │   │   ├── forgot-password-screen.tsx # new (Batch 5)
│   │   │   └── reset-password-screen.tsx  # new (Batch 5)
│   │   ├── stores/
│   │   │   └── auth.store.ts              # zustand auth state (user, status) — see note below
│   │   ├── types/
│   │   │   ├── auth.types.ts              # FIX — replace stale medical-system types with backend shape
│   │   │   └── navigation.type.ts         # exists
│   │   └── navigation.tsx                 # AuthStack — exists, extend screens list
│   └── RootNavigator.tsx                  # auth-gated root — exists, add App stack branch
├── shared/
│   ├── components/                        # design system — untouched
│   ├── config/
│   │   └── api-client.ts                  # EXISTS — rewrite interceptors in place
│   ├── lib/
│   │   └── secure-storage.ts              # NEW — Keychain adapter
│   └── constants/
│       └── index.ts                       # storage keys — extend, keep names
└── App.tsx                                # providers — add QueryClientProvider if missing
```

**Conventions to respect (from project README):**

- Files: `kebab-case`; components `PascalCase`; functions/vars `camelCase`.
- **Repositories** own API/persistence calls; **hooks** own business logic and react-query;
  screens/components stay thin and presentational.
- Types: explicit `interface`/`type`, no `any`.
- Styling: NativeWind + `cn()` from `tailwind-merge`.
- i18n: `react-i18next` with per-module `locales/` namespaces.
- Styling/state: the project does **not** currently use zustand. Two acceptable options:
  - **preferred:** `zustand` store inside `modules/Auth/stores/` — smallest change, mirrors
    the web app, survives navigator remounts;
  - alternative: React Context provider in `src/providers/` per the project's stated pattern.
  Pick one, don't mix both.

### 3.3 Dependencies to add

```bash
npm install zustand react-native-keychain
cd ios && pod install && cd ..
```

- **react-native-keychain** — access/refresh tokens live in the iOS Keychain / Android Keystore, never in AsyncStorage.
- **zustand** — auth state (see conventions note above).

For env config: the README documents `.env` (`BACKEND_API_URL`, `MODE_ENV`), but nothing
consumes it yet — `shared/constants/index.ts` is hardcoded. Either wire `react-native-config`
(recommended, needs `react-native-config` + babel/metro setup) or keep constants and set the
URL per environment manually. Decide in Batch 1.

---

## 4. Implementation steps

### Step 1 — Secure storage adapter (`src/shared/lib/secure-storage.ts`)

```ts
import * as Keychain from 'react-native-keychain';

const SERVICE = 'com.escooly.auth';

export const secureStorage = {
  async set(key: string, value: string) {
    await Keychain.setGenericPassword(key, value, { service: `${SERVICE}.${key}` });
  },
  async get(key: string): Promise<string | null> {
    const c = await Keychain.getGenericPassword({ service: `${SERVICE}.${key}` });
    return c ? c.password : null;
  },
  async remove(key: string) {
    await Keychain.resetGenericPassword({ service: `${SERVICE}.${key}` });
  },
};
```

Storage keys (keep names aligned with web): `auth_token`, `refresh_token`, `token_type`.
Non-secret data (`user_data` cache, zustand persist) can stay in AsyncStorage.

### Step 2 — Endpoints & types (port from web, adjust)

`constants/api-routes.constant.ts`:

```ts
export const AUTH_ENDPOINTS = {
  LOGIN: '/api/v1/login',
  LOGOUT: '/api/v1/logout',
  REFRESH: '/api/v1/refresh',
  USER: '/api/v1/user',
  UPDATE_PASSWORD: '/api/v1/update-password',
  RESEND_EMAIL: '/api/v1/email/resend',
  FORGOT_PASSWORD: '/api/v1/forgot-password',
  RESET_PASSWORD: '/api/v1/reset-password',
};
```

> ⚠️ Verify the exact prefix: the web uses `API_VERSIONS.V1` — check
> `front-scooly/src/shared/constants/api-versions.ts` and the backend
> `Modules/Auth/app/Providers/RouteServiceProvider.php` for the real prefix (`/api/v1` vs `/api/auth`...).

`types/auth.types.ts`: copy `Auth`, `AuthResponse`, `Role` from
`front-scooly/src/modules/auth/types/auth.types.ts`, **plus**:

```ts
export interface AuthResponse {
  token_type: string;
  access_token: string;
  expires_in?: number;
  refresh_token?: string; // mobile only — see Option A (backend change)
  user: Auth;
  is_impersonating: boolean;
}
```

The web-only relations (`Guardian`, `Student`, `Staff` imports) can be typed as `any`/minimal
interfaces in v1 — copy only what the mobile app renders.

### Step 3 — Session lib (`modules/Auth/lib/session.ts`)

Port the web logic, replacing cookies with secure storage:

```ts
// applyAuthResponse(data): store access_token + refresh_token in keychain, user in zustand
// clearSession(): wipe keychain keys + AsyncStorage auth keys + zustand reset
// refreshSession(): single-flight — one in-flight promise shared by concurrent callers:
//
//   let inflight: Promise<string> | null = null;
//   export const refreshSession = (failedToken?: string): Promise<string> => {
//     inflight ??= (async () => {
//       const latest = await secureStorage.get(AUTH_TOKEN);
//       if (latest && failedToken && latest !== failedToken) return latest; // another caller rotated already
//       const refreshToken = await secureStorage.get(REFRESH_TOKEN);
//       if (!refreshToken) throw new Error('No refresh token');
//       const res = await axios.post(`${API_URL}${AUTH_ENDPOINTS.REFRESH}`, { refresh_token: refreshToken });
//       const data = res.data.data;
//       if (!data?.access_token) throw new Error('Empty refresh response');
//       await applyAuthResponse(data);
//       return data.access_token;
//     })().finally(() => { inflight = null; });
//     return inflight;
//   };
//
// IMPORTANT: use bare axios (not apiClient) so the 401 interceptor never recurses into itself.
```

### Step 4 — Axios client rewrite (`src/shared/config/api-client.ts`)

Keep the existing file-upload conversion. Replace the response interceptor's 401 handling:

```
on 401 (except login/forgot/reset/resend and except /refresh|/logout themselves):
  if first retry of this request and an access token exists:
      cfg._retried = true
      token = await refreshSession(failedToken)   // throws if session is really over
      replay original request with new Bearer
on refresh failure OR non-retriable 401:
      clearSession() + reset zustand + navigation resets to Auth stack
      (do NOT redirect inside the interceptor — emit an event / set store status
       and let RootNavigator react, see Step 6)
on 429: keep session, surface retryAfter
on 422: denormalize errors with formatErrorApi (already exists)
```

Also remove the global `showToast.error` on every non-401/422 — on mobile, let screens decide
(login form shows its own throttle/invalid-credentials message). Keep toasts for network errors only.

Also add `X-Client: mobile` header on every request (supports backend Option A).

### Step 5 — Auth store (`modules/Auth/stores/auth.store.ts`)

```ts
type AuthStatus = 'unknown' | 'authenticated' | 'unauthenticated';

type AuthStore = {
  user: Auth | null;
  status: AuthStatus;          // drives the root navigator
  isImpersonating: boolean;
  setUser: (user: Auth) => void;
  setStatus: (s: AuthStatus) => void;
  reset: () => void;
};
// zustand + persist to AsyncStorage (user cache only — never tokens)
```

### Step 6 — Navigation gating (`src/modules/RootNavigator.tsx`)

```tsx
// bootstrap on app start:
//   status = 'unknown' → try refreshSession() (an access token may be expired but the
//   refresh token still valid) → 'authenticated', otherwise 'unauthenticated'
//
// <NavigationContainer>
//   {status === 'unknown'        → <SplashScreen />}
//   {status === 'unauthenticated'→ <AuthStack />}        (login, forgot password)
//   {status === 'authenticated'  → <AppStack />}         (future home/tabs)
// </NavigationContainer>
```

On logout / session expiry: `clearSession()` + `setStatus('unauthenticated')` — the navigator
switches automatically, no imperative navigation needed from interceptors.

### Step 7 — Query hooks (`modules/Auth/hooks/use-*.ts`)

Port the web hooks: `useLoginMutation`, `useMeQuery`, `useLogoutMutation`,
`useForgotPasswordMutation`, `useResetPasswordMutation`, `useUpdatePasswordMutation`.
Login success handler: `applyAuthResponse(data)` + `setStatus('authenticated')`.

### Step 8 — Login screen wiring

- Wire `login-form.tsx` (react-hook-form + zod `loginSchema`) to `useLoginMutation`.
- Map 422 errors onto form fields; map 401 → "invalid credentials"; 429 → throttle message with retry delay.
- Add a "Forgot password?" link → `forgot-password-screen.tsx` (email field → success toast).
- Reset password deep-link handling (`verify` / `reset-password` URLs) can be a v2 item —
  the web app handles these in the browser already.

### Step 9 — Logout

Call `POST /logout` best-effort (revokes the family server-side — pass the refresh token in the
body per Option A), then **always** `clearSession()` locally even if the request fails.

---

## 5. Security checklist

- [ ] Tokens in Keychain/Keystore only — never AsyncStorage, never logs.
- [ ] `logOnDev` must never print tokens in production builds (`__DEV__` guard).
- [ ] HTTPS only in production; remove cleartext HTTP permission for release builds
      (Android `usesCleartextTraffic`, iOS ATS exceptions — fine for local dev only).
- [ ] No token in error reporting/analytics payloads.
- [ ] Refresh token rotation respected: never reuse an old refresh token after a successful refresh
      (the single-flight implementation handles this).
- [ ] On 423/403 account states, surface a proper message rather than looping.

## 6. Backend work requested (Option A) — to hand to the backend owner

1. `POST /api/v1/login`: when request has `X-Client: mobile`, include `refresh_token` (raw) in
   the JSON response body (in addition to the cookie — keep web behavior unchanged).
2. `POST /api/v1/refresh`: accept `refresh_token` in the request body as an alternative to the
   cookie; same rotation/reuse-detection logic.
3. `POST /api/v1/logout`: accept body refresh token as fallback for family revocation.
4. (Nice to have) device sessions: `device_name` field so users can revoke sessions per device later.

## 7. Testing plan

- [ ] Login success → tokens in Keychain, user in store, navigator switches to app.
- [ ] Login wrong password → inline error, no token stored.
- [ ] Login throttled (6+ rapid attempts) → throttle message, session untouched.
- [ ] Kill app, reopen within 14 days → silent refresh → straight into the app.
- [ ] Let access token expire (or tamper it) → next API call silently refreshes and succeeds.
- [ ] Tamper the refresh token → refresh fails → session cleared → back to login.
- [ ] Two parallel API calls with expired token → exactly ONE `/refresh` network call.
- [ ] Logout → keychain empty, family revoked (reusing the old refresh token fails).
- [ ] Airplane mode → network error toast, session preserved.
