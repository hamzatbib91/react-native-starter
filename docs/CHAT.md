# Chat / Communication — Mobile Implementation Guide (e-scooly)

> Full feature + realtime (WebSocket) reference for building chat in `mobile-scooly`.
> Web reference: `front-scooly/src/modules/communication` + `src/shared/realtime`.
> Backend: `backend-scooly/Modules/Communication` (REST + broadcast events) and
> Laravel **Reverb** WebSocket server.

---

## 1. Module name

**Use `src/modules/Communication/`** (PascalCase — mirrors backend `Modules/Communication`
and web `src/modules/communication`).

```
src/modules/Communication/
├── components/
│   ├── chat/
│   │   ├── conversation-list-item.tsx
│   │   ├── conversation-thread.tsx
│   │   ├── message-bubble.tsx
│   │   ├── message-composer.tsx
│   │   ├── attachment-preview.tsx
│   │   └── presence-label.tsx
│   └── whatsapp/                  # admin-only, v2 (see §7)
├── constants/
│   ├── api-routes.constant.ts     # COMMUNICATION_ENDPOINTS (port from web)
│   └── query.constant.ts          # QUERY_CONVERSATIONS_KEY, QUERY_MESSAGES_KEY, ...
├── hooks/
│   ├── use-conversations.ts       # list + direct/group starters
│   ├── use-messages.ts            # paginated history + send/edit/delete
│   ├── use-message-receipts.ts    # mark read/delivered/played
│   ├── use-typing.ts              # typing indicator (send + receive)
│   └── use-conversation-channel.ts# websocket subscription per conversation
├── lib/
│   ├── message-cache.ts           # optimistic insert, socket upserts, receipt patching
│   ├── conversation-display.ts    # title/preview/avatar resolution
│   └── echo.ts                    # Reverb client setup (see §5)
├── locales/{en,fr,ar}.json
├── repositories/
│   ├── conversation-repository.ts
│   └── message-repository.ts
├── schemas/
│   └── send-message.schema.ts
├── screens/
│   ├── conversations-screen.tsx   # inbox list
│   ├── chat-screen.tsx            # thread view
│   └── new-chat-screen.tsx        # contacts picker / start direct or group
└── types/
    ├── conversation.types.ts
    ├── message.types.ts
    └── navigation.type.ts
```

Shared realtime infra goes in `src/shared/realtime/` (provider + echo instance),
mirroring `front-scooly/src/shared/realtime/`.

---

## 2. Feature inventory (everything the web chat does)

### Conversations
- Inbox list sorted by `last_message_at`, with `unread_count` badges
- Types: `direct` (1:1), `group`, `school`, `class` (`classe_id`)
- Start direct chat from contacts (`POST /conversations/direct`)
- Create group (`POST /conversations`), add/remove participants, set roles (`admin`/`member`)
- Class conversation shortcut (`GET /conversations/class/{classeId}`)
- Per-user preferences: mute / archive / pin / **clear chat** (`PATCH .../preferences`, `POST .../clear`)
- Contacts search (`GET /conversations/contacts`)

### Messages
- Types: `text`, `image`, `file`, `voice`
- Attachments: images/files/PDFs (PDFs get a blurred cover + compression server-side);
  signed URLs ~2 h — **never persist them**, refetch on reopen
- Voice notes: record, playback speed, `played_at` receipt
- Replies/quotes (`reply_to`, `reply_to_id`), forward to another conversation
- Edit (`is_edited`, `edited_at`), delete-for-everyone tombstone (`is_deleted`)
- Emoji reactions (`PUT .../reaction`, `reactions_summary` aggregated)
- Optimistic send with `client_id`, swap on server echo

### Receipts & presence (WhatsApp-style ticks)
- `delivered_at` → ✓✓ grey, `read_at` → ✓✓ blue (`read_by[]` per message)
- `played_at` for voice notes; `GET .../readers` for "seen by" list
- Typing indicator (`POST .../typing` throttled 60/min, `kind: text|voice`)
- Online presence via `presence-chat` channel + REST `is_online`/`last_seen_at` fallback
  (respects user's `show_presence` privacy setting)

### WhatsApp bridge (school admin feature — likely v2 for mobile)
- GOWA engine pairing (QR / pair-code), send/receive WhatsApp messages,
  bot menus (grades, fees+RIB, absence, calendar, contact)
- See backend docs: `Modules/Communication/docs/workflow.md` (served at
  `GET /api/v1/communication/docs`)

---

## 3. REST API (`/api/v1`, Bearer JWT + `X-current-school-id`)

### Conversations
```
GET    /conversations                        # inbox (paginated, unread_count, preview)
POST   /conversations                        # create group { name?, participant_ids[] }
POST   /conversations/direct                 # { user_id } → get-or-create 1:1
GET    /conversations/class/{classeId}       # class channel
GET    /conversations/contacts               # searchable contact list
GET    /conversations/{id}                   # detail + participants
PATCH  /conversations/{id}                   # rename / meta
POST   /conversations/{id}/participants      # add members
DELETE /conversations/{id}/participants/{userId}
PATCH  /conversations/{id}/participants/{userId}/role   # admin|member
PATCH  /conversations/{id}/preferences       # { muted, archived, pinned, cleared }
POST   /conversations/{id}/clear             # clear for me
```

### Messages
```
GET    /conversations/{cid}/messages         # paginated history (before_id cursor)
POST   /conversations/{cid}/messages         # send { body?, type, attachment?, reply_to_id? }
PATCH  /conversations/{cid}/messages/{mid}   # edit body
DELETE /conversations/{cid}/messages/{mid}   # delete for everyone
POST   /messages/read                        # { message_ids[] } bulk read
POST   /messages/delivered                   # { message_ids[] } bulk delivered
POST   /conversations/{cid}/messages/{mid}/read     # single read
POST   /conversations/{cid}/messages/{mid}/played   # voice played
POST   /conversations/{cid}/typing           # { is_typing, kind? } — throttle 60/min
POST   /conversations/{cid}/messages/{mid}/forward  # { target_conversation_id }
PUT    /conversations/{cid}/messages/{mid}/reaction # { emoji } toggle
GET    /conversations/{cid}/messages/{mid}/readers  # seen-by list
GET    /conversations/{cid}/messages/{mid}/attachment # download (auth'd)
GET    /messages/participant-context/{userId}       # role/class context badge
```

### WhatsApp config (admin only — see §7)
`whatsapp-config` show/upsert/enable/disable/status/qr/pair-code/logout/reconnect/
send-test/webhook-secret[/rotate]; public `whatsapp-webhook` (GOWA → backend).

---

## 4. Data model (port these types)

From `front-scooly/src/modules/communication/types/`:

- `Conversation`: `id, name|null, type(direct|group|school|class), created_by,
  school_id, classe_id, unread_count, last_message_at, participants[], messages[] (preview)`
- `ConversationParticipant`: `user_id, role(admin|member), last_read_at,
  muted_at, archived_at, pinned_at, cleared_at, user{ id,name,email,avatar,is_online,last_seen_at }`
- `Message`: `id, conversation_id, sender_id, body|null, type, attachment{ type,url,name,
  mime,size,cover_url?,duration_ms? }, read_by[{user_id,read_at,delivered_at,played_at}],
  reply_to, is_edited, is_deleted, is_forwarded, reactions_summary[{emoji,count,users}]`
- Payloads: `MessageSent` = `{ id, conversation_id, sender_id, sender_name, body, type,
  attachment, created_at, message? }`; `MessagesRead` = `{ conversation_id, user_id,
  message_ids[], read_at }`; `MessagesDelivered` similar; `MessagePlayed` similar;
  `UserTyping` = `{ conversation_id, user_id, user_name, is_typing, kind }`;
  `MessageUpdated` = `{ message }` (full replacement for edits/tombstones).

---

## 5. WebSocket / Reverb — how it works and what mobile needs

### How the web does it

1. `RealtimeProvider` creates **one Echo instance** when `userId + access token +
   current_school_id` exist; re-creates on school switch (auth is school-scoped).
2. `createEcho()` (`src/shared/lib/echo.ts`) config:
   - broadcaster `reverb`, `key = NEXT_PUBLIC_REVERB_APP_KEY` (public app key only)
   - host `NEXT_PUBLIC_REVERB_HOST` (prod: `api.e-scooly.com`), port 443, `wss`
   - **channel auth**: `POST /broadcasting/auth` with `{ socket_id, channel_name }`
     through the axios client → Bearer token + `X-current-school-id` attached;
     a 401 triggers silent refresh + retry automatically.
3. Channels:
   - `private-chat.conversation.{id}` — per-thread events (authorized by
     `Modules/Communication/Broadcasting/ConversationChannel.php`: must be a participant,
     or admin overseeing a group)
   - `presence-chat` — global online list; member info `{ id, name, avatar, last_seen_at }`
   - `private-Modules.User.Models.User.{id}` — per-user notifications
4. Events broadcast on conversation channels (`broadcastAs` names — subscribe to BOTH
   the bare and dotted forms on web; on pusher-js the event name arrives as broadcast):

   | Event | Payload | Action |
   |---|---|---|
   | `MessageSent` | flat fields + full `message` | insert/optimistic-swap, queue delivered receipt, mark read if focused |
   | `MessageUpdated` | `{ message }` | replace message in cache (edit/delete) |
   | `MessagesRead` | `{ conversation_id, user_id, message_ids, read_at }` | flip ticks to blue |
   | `MessagesDelivered` | `{ conversation_id, user_id, message_ids, delivered_at }` | flip ticks to grey ✓✓ |
   | `MessagePlayed` | similar | voice played state |
   | `UserTyping` | `{ conversation_id, user_id, user_name, is_typing, kind }` | typing indicator, auto-hide after 4 s |

5. REST stays the source of truth: on socket `connected`, invalidate message +
   conversation queries to catch anything missed while offline.

### What mobile needs

**Recommended: `laravel-echo` + `pusher-js`.** `pusher-js` works in React Native
(RN ships a global `WebSocket`). Setup mirrors the web:

```bash
npm install laravel-echo pusher-js
npm install -D @types/pusher-js
```

```ts
// src/modules/Communication/lib/echo.ts
import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import { Platform } from 'react-native';
import apiClient from '@/shared/config/api-client';   // your axios instance

(globalThis as any).Pusher = Pusher;

export function createEcho() {
  return new Echo({
    broadcaster: 'reverb',
    key: REVERB_APP_KEY,               // public key only — never the secret
    wsHost: REVERB_HOST,               // api.e-scooly.com
    wsPort: 443,
    wssPort: 443,
    forceTLS: true,
    enabledTransports: ['ws', 'wss'],
    channelAuthorization: {
      customHandler: ({ socketId, channelName }, callback) => {
        apiClient
          .post('/broadcasting/auth', { socket_id: socketId, channel_name: channelName })
          .then((res) => callback(null, res.data))
          .catch((err) => callback(new Error(err?.message ?? 'auth failed'), null));
      },
    },
  });
}
```

Env vars needed in mobile `.env`: `REVERB_APP_KEY`, `REVERB_HOST`, `REVERB_PORT`,
`REVERB_SCHEME` (local dev Reverb: `http://<LAN-IP>:8080`).

> Note: `laravel-echo` assumes a `window` in places — in RN set
> `(globalThis as any).window = globalThis` defensively, or fall back to raw
> `pusher-js` (`pusher.subscribe('private-...')`, `channel.bind('MessageSent', ...)`)
> which needs no polyfill. Either way, **channel auth still goes through
> `POST /broadcasting/auth`** — never embed the Reverb secret in the app.

### Mobile lifecycle rules (important on phones)

- Create the Echo instance **once** at app level after auth (in a `RealtimeProvider`
  under `App.tsx`), not per screen.
- AppState `background` → `echo.disconnect()`; `active` → reconnect + invalidate
  queries (mobile sockets die aggressively; REST catch-up covers the gap).
- Subscribe to `chat.conversation.{id}` only while `ChatScreen` is mounted;
  unsubscribe + flush pending `delivered` receipts on unmount.
- Typing events: send `is_typing: true` on text change (throttled), `false` on send/
  blur; auto-clear indicator after ~4 s without events.
- Receipts: batch `delivered` ids and flush ~400 ms after arrival (same as web);
  call `markAsRead` when the thread is focused/visible.

---

## 6. Implementation batches

| Batch | Scope | Done when |
|---|---|---|
| M1 | Module skeleton + repositories + types + query hooks (conversations list, messages history, send text) | Inbox + thread work over REST, optimistic send |
| M2 | Realtime: echo setup, `use-conversation-channel` port, message-cache port, receipts (delivered/read) | Two devices see messages live, ticks update |
| M3 | Typing indicator + presence + message actions (reply, forward, edit, delete, reactions) | Full parity with web thread features |
| M4 | Attachments: image/file picker, upload progress, voice record/playback | Send & play all 4 message types |
| M5 | Polish: mute/archive/pin/clear, contacts/new-chat screens, i18n en/fr/ar, RTL | Feature-complete inbox |
| M6 (v2) | WhatsApp admin config screens | Only if mobile targets school admins |

Depends on: **Auth batches** (Bearer token) + school selection (`X-current-school-id`
header — chat is school-scoped; without it the API returns the wrong scope).
