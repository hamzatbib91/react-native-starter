# Realtime (WebSocket) Troubleshooting — e-scooly Mobile

> Why chat realtime was dead in the mobile app, the exact fix, and a checklist for
> diagnosing any future realtime failure. Environment: RN 0.79, `laravel-echo` + `pusher-js` 8.6,
> backend Laravel Reverb behind nginx (`wss://api.e-scooly.com:443`).

---

## 1. Root cause (confirmed 2026-11-28)

**`enabledTransports: ['wss']` in `src/modules/Communication/lib/echo.ts` silently killed
the connection.**

pusher-js v8 registers its WebSocket transport under the name **`ws` only** — there is no
transport named `wss` in any build (web, node, react-native). TLS is controlled by
`forceTLS: true`, not by the transport key. The production config filtered the transport
list down to a name that doesn't exist → **zero usable transports** → pusher-js never even
opens a socket, and it does so **without a visible error** (state just goes
`failed → disconnected`).

### Proof (run against production)

```
config enabledTransports: ['wss']  →  state: failed → disconnected, TIMEOUT, never connects
config enabledTransports: ['ws']   →  state: connecting -> connected  ✓ (~1 s)
```

Direct raw-socket handshake to `wss://api.e-scooly.com/app/<key>` also returns
`101 Switching Protocols` + `pusher:connection_established` — the server was never the problem.

### The fix (already applied)

```ts
// echo.ts — one line:
enabledTransports: ['ws'],   // NOT ['wss'] — 'wss' doesn't exist as a transport key
```

TLS is still enforced by `forceTLS: config.secure` — you still get `wss://` in production.
This bug is invisible in local dev because the local branch evaluated to `['ws']` —
classic "works on my machine".

**Restart Metro with cache reset after pulling the fix:** `npm start -- --reset-cache`.

---

## 2. Verification on device

1. Open the chat screen; in Metro logs you should see pusher connect (add the debug
   logging from §4 if unsure).
2. Send a message **from the web app** to the same conversation → it must appear on
   mobile **without refresh**.
3. Watch ticks: send from mobile → read on web → the ✓✓ turns blue live.
4. Typing indicator appears cross-platform.
5. Put the app in background 30 s → foreground → messages still live (the
   `RealtimeProvider` reconnects + invalidates queries on `active`).

---

## 3. Diagnostic checklist (work top-down — the chain has 4 links)

Realtime = socket connect → channel auth → channel subscribe → event names.
Each link fails differently:

### Link 1 — Socket never connects (`state` never reaches `connected`)

| Check | How |
|---|---|
| `enabledTransports` includes `wss`? | **The original bug.** Must be `['ws']` or omitted. |
| Correct host/port/scheme? | Prod: `api.e-scooly.com`, port `443`, `forceTLS: true`. Local dev: Reverb runs on `http://<LAN-IP>:8080` — the **LAN IP, not localhost** (a phone can't reach your Mac's localhost) |
| Server reachable? | Raw test: `python3` handshake script or `curl -i -N -H "Connection: Upgrade" -H "Upgrade: websocket" "https://api.e-scooly.com/app/<key>?protocol=7"` — expect `101` |
| Reverb running? | On the server: `php artisan reverb:start` (or supervisor). Local backend `.env`: `REVERB_HOST=localhost REVERB_PORT=8080 REVERB_SCHEME=http` |
| NetInfo present? | The RN build of pusher-js requires `@react-native-community/netinfo` — it IS installed (^11). If the import crashes the bundle, echo never initializes. pusher-js declares ^12 — upgrade if you see module-resolution errors: `npm install @react-native-community/netinfo@^12` |
| AppState lifecycle | `RealtimeProvider` disconnects on background — reconnect logic only runs when `status === 'authenticated'` |

### Link 2 — Channel auth fails (connected, but `private-*` subscribe errors)

Symptoms: `pusher:subscription_error`, console warning `chat channel denied`.

| Check | How |
|---|---|
| Endpoint correct? | `POST {API}/broadcasting/auth` — note: **root path, NOT `/api/v1/broadcasting/auth`** (registered by `withBroadcasting` in `bootstrap/app.php`, middleware `api` + `auth:api`). Mobile posts the same path as web — correct. |
| Bearer token valid? | The auth call goes through `apiClient` — same interceptor as REST. If chat REST works, token attachment works. Expired JWT → 401 → auth fails → subscribe fails. |
| School context? | Mobile doesn't send `X-current-school-id`. `ConversationChannel` only rejects when the header IS present AND mismatched — missing header is fine for participants. But if you add school selection later, it must be correct or group channels 403. |
| Membership? | Only participants can join `private-chat.conversation.{id}` (plus admin/super_admin for non-direct). Test with a conversation the user actually belongs to. |
| Response shape | Must be `{ auth: "key:signature" }` (+ `channel_data` for presence). Backend test reference: `Modules/Communication/tests/Feature/ChatBroadcastTest.php`. |

### Link 3 — Subscribed but no events

| Check | How |
|---|---|
| Event names | Backend uses custom `broadcastAs` (`MessageSent`, `MessagesRead`, `MessagesDelivered`, `MessagePlayed`, `UserTyping`, `MessageUpdated`). Echo strips the leading-dot convention: listen with `'.MessageSent'` (dotted = exact name). Bare `MessageSent` gets namespaced to `App.Events.*` and **never fires** — the mobile hook already subscribes to both, keep it that way. |
| `toOthers()` | Backend broadcasts `MessageSent` with `->toOthers()` — the **sender's own device doesn't get it** (by design; the optimistic insert covers it). Test cross-device or web→mobile. |
| Events actually fired? | Check backend logs / Reverb console (`reverb:start --debug`) when a message is sent. No broadcast → server-side issue, not mobile. |
| Queue driver | Events implement `ShouldBroadcast` — if `QUEUE_CONNECTION=sync` issues arise or the queue worker is down, broadcasts may never dispatch. Check `php artisan queue:work` is running. |

### Link 4 — Events arrive but UI doesn't update

- Cache update goes through `upsertMessageInCache` / `patchReceipts` — verify the
  react-query key matches (`[QUERY_MESSAGES_KEY, conversationId]`).
- `conversationId` must be a **number**, consistently — string/number key mismatch means
  patches land in a cache nobody reads.
- REST refetch on reconnect: `RealtimeProvider` invalidates `QUERY_CONVERSATIONS_KEY`
  on foreground — confirm it also invalidates the open thread's messages.

---

## 4. Debug tooling — paste in temporarily when diagnosing

```ts
// echo.ts — after creating the instance, log everything (dev only):
if (__DEV__) {
  const conn = (echoInstance.connector as any).pusher.connection;
  conn.bind('state_change', (s: any) => console.log('[echo] state', s.previous, '->', s.current));
  conn.bind('error', (e: any) => console.warn('[echo] error', e));
  conn.bind('connected', () => console.log('[echo] connected, socket', conn.socket_id));
}

// use-conversation-channel.ts — log subscriptions and events:
channel
  .listen('.MessageSent', (p) => { console.log('[chat] MessageSent', p.id); onMessageSent(p); })
// and subscription status:
const ch = (echo.connector as any).pusher.channel(`private-chat.conversation.${conversationId}`);
ch?.bind('pusher:subscription_succeeded', () => console.log('[chat] subscribed'));
ch?.bind('pusher:subscription_error', (e: any) => console.warn('[chat] subscription_error', e));
```

Expected healthy sequence in logs:
```
[echo] state initialized -> connecting
[echo] state connecting -> connected
[chat] subscribed
[chat] MessageSent 4821
```

Anything missing tells you exactly which link broke (§3).

---

## 5. Reference: the corrected echo config

```ts
echoInstance = new Echo({
  broadcaster: 'pusher',
  Pusher: Pusher as never,
  key: REVERB_APP_KEY,          // public key — safe to embed
  cluster: 'mt1',               // required by pusher-js, ignored by Reverb
  wsHost: config.host,          // api.e-scooly.com  (LAN IP in local dev)
  wsPort: config.secure ? 443 : config.port,   // 8080 in local dev
  wssPort: 443,
  forceTLS: config.secure,      // true in prod → wss://
  disableStats: true,
  enabledTransports: ['ws'],    // ← THE fix. 'wss' is not a transport name.
  authorizer: (channel) => ({
    authorize: (socketId, callback) => {
      apiClient
        .post('/broadcasting/auth', { socket_id: socketId, channel_name: channel.name })
        .then((res) => callback(false, res.data))
        .catch((err) => callback(err, null));
    },
  }),
});
```

## 6. Known secondary improvements (not blockers)

- **netinfo version**: pusher-js 8.6 declares `@react-native-community/netinfo@^12`;
  you have ^11. Works today, but upgrade when convenient to avoid Metro peer warnings.
- **Token expiry during channel auth**: if the access token expires mid-session,
  `/broadcasting/auth` 401s and private channels fail until re-auth. Once the silent
  refresh interceptor (Auth Batch 2) is solid, this self-heals on the next subscribe.
- **School header**: when mobile adds school switching, include `X-current-school-id`
  in the auth request — it flows automatically since auth goes through `apiClient`.
