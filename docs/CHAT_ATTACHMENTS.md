# Chat Attachments — PDF, Voice, Image (e-scooly Mobile)

> Implementation guide for the three media types in mobile chat.
> Web reference: `front-scooly/src/modules/communication/components/`
> (`pdf-attachment.tsx`, `voice-note-player.tsx`, `message-bubble.tsx`, `message-composer.tsx`).
> Backend: `backend-scooly/Modules/Communication` (`MessagingService`, `ProcessPdfAttachment`,
> `MessageController`).

---

## 1. Backend contract (what you get for free — do NOT rebuild this)

### Upload

```
POST /api/v1/conversations/{cid}/messages   (multipart/form-data)
Fields:  file          — binary, max 20 MB
         body?         — caption text (max 10000)
         duration_ms?  — voice notes only
         reply_to_id?  — optional quote
```

**Mime whitelist** (422 otherwise): `image/jpeg png webp gif` · `application/pdf` ·
`text/plain` · `audio/ogg mpeg mp4 webm wav x-wav x-m4a aac` · `video/webm mp4` ·
`application/msword` + `.docx` · `vnd.ms-excel` + `.xlsx`.

Backend **infers the type** from the mime — clients never send `type`:
- `image/*` → `type: 'image'` + generates a small JPEG **cover** server-side (`cover_path`)
- any audio mime → `type: 'voice'`
- everything else → `type: 'file'` (PDFs stay `file` — detect them by mime)

### Post-processing pipeline (async — important!)

- **PDFs**: `ProcessPdfAttachment` job compresses the file (Ghostscript) and renders a
  blurred page-1 cover. This happens **after** the upload responds, then a
  **`MessageUpdated`** broadcast patches the message with `cover_url`, compressed `size`
  and `original_size`. Mobile must already listen to `MessageUpdated` — the cover just
  appears when ready. No client-side PDF rendering needed for thumbnails.
- **Images**: cover JPEG is generated synchronously during upload — `cover_url` may be
  present immediately.

### Message payload (`attachment` object)

```ts
{
  type: 'text' | 'image' | 'file' | 'voice';
  url: string;                // signed URL, ~2 h expiry — NEVER persist, refetch messages
  name: string;
  mime: string;
  size: number;               // post-compression bytes
  original_size?: number;     // PDFs only — pre-compression
  cover_url?: string | null;  // PDF blurred page-1 / image JPEG thumb — server-generated
  duration_ms?: number | null;// voice notes
}
```

### Download

`GET /conversations/{cid}/messages/{mid}/attachment` streams the original file
(authenticated — use when the signed URL expired or the user wants to "open in files").

---

## 2. UI spec per type (what the web renders — replicate on mobile)

### Image
- Bubble shows the **cover/thumb** (or direct `url`), rounded corners, tap → fullscreen
  lightbox with pinch-to-zoom.
- Placeholder while `attachment_loading === 'image'`: skeleton `~208×160`.

### Voice
- Player row in bubble: play/pause button, waveform bars (~36 bars), duration `m:ss`
  label; duration/mic turns **blue when listened**.
- Only one voice note plays at a time globally.
- First play fires `POST .../played` receipt (`onFirstPlay`).
- Composer: press-and-hold mic → recording UI (timer + slide-to-cancel hint);
  release → send with `duration_ms`; backend broadcasts `UserTyping` with `kind: 'voice'`
  while recording.

### PDF
- Card layout: cover image (`cover_url`) or icon placeholder, footer with
  `filename` + `"PDF • size • pages"` (size shows `original → compressed` when both exist,
  e.g. `12.3 Mo → 2.1 Mo` — use Ko/Mo formatting like web).
- Tap → full-screen PDF viewer.
- While cover is missing (job still running): show blurred/icon skeleton — it will
  patch itself via `MessageUpdated`.

### Other files (doc/xls/txt/video)
- Row: file icon, name (truncated), size; tap → download/open externally.

---

## 3. React Native implementation

### 3.1 Packages

```bash
npm install react-native-image-picker react-native-document-picker \
  react-native-audio-recorder-player react-native-pdf react-native-image-viewing
cd ios && pod install && cd ..
```

| Package | Role | Notes |
|---|---|---|
| `react-native-image-picker` | camera/gallery pick | already used in your other app (EdOffice) |
| `react-native-document-picker` | PDF/doc/xls pick | returns `{ uri, type, name, size }` |
| `react-native-audio-recorder-player` | voice record + playback | record **m4a/aac** (see §3.3) |
| `react-native-pdf` | full-screen PDF viewer | same package as EdOffice |
| `react-native-image-viewing` | image lightbox w/ zoom | |

Permissions: iOS `NSMicrophoneUsageDescription`, `NSPhotoLibraryUsageDescription`,
`NSCameraUsageDescription` in `ios/*/Info.plist`; Android `RECORD_AUDIO` +
`READ_MEDIA_IMAGES` in `AndroidManifest.xml`.

### 3.2 Upload (works today — check your axios client)

`src/shared/config/api-client.ts` already converts RN file objects `{ uri, type, name }`
to `FormData`. Sending is:

```ts
await messageRepository.send(conversationId, {
  body: caption,
  file: { uri: asset.uri, type: asset.type, name: asset.fileName }, // picker's shape
  duration_ms,     // voice only
});
```

Optimistic UI: insert a temp message with `client_id` + `attachment_loading: 'image'`
before upload, swap when the server responds / `MessageSent` echoes (same as text flow).

### 3.3 Voice recording — critical mime detail

The web records **ogg/webm opus** in browsers. On mobile, **record AAC/M4A** — it's the
only format both platforms record natively AND the backend accepts
(`audio/x-m4a`, `audio/aac`, `audio/mp4`):

```ts
import AudioRecorderPlayer from 'react-native-audio-recorder-player';

// iOS: .m4a — Android: .m4a too (AAC encoder)
const path = await audioRecorderPlayer.startRecorder();   // default is m4a/aac
// on stop:
const result = await audioRecorderPlayer.stopRecorder();
// upload with type: 'audio/x-m4a', name: `voice-note-${Date.now()}.m4a`
```

Do NOT send `audio/mpeg` unless you actually encoded mp3 (you didn't — label it by real
encoder). Upload shape: `{ uri: result, type: 'audio/x-m4a', name: 'voice-note.m4a' }`
+ `duration_ms` measured on-device.

Recording UX:
- mic press-and-hold → timer UI, send `typing { is_typing: true, kind: 'voice' }`
  every ~2 s (receivers auto-hide after 4 s, same as web);
- slide left/up to cancel → discard file, `typing false`;
- release → stop, upload.

Playback:
- `startPlayer(url)` — global singleton (one at a time), progress callback drives the
  progress bar; speed toggle 1×/1.5×/2× (`setPlaybackSpeed` on iOS; Android partial);
- on first play: `POST /conversations/{cid}/messages/{mid}/played`;
- waveform: web decodes PCM for real peaks — on mobile, **skip real analysis**:
  render static decorative bars (random-ish heights scaled by `duration_ms` chunks) —
  visually identical at a glance, zero decoding cost.

### 3.4 PDF rendering

- Bubble card: show `cover_url` if present (it's a plain JPEG — `<Image>`); else file
  icon + skeleton. Footer: `PDF • {size} • {pages?}` — note: the backend meta does NOT
  include a page count (web counts pages client-side via pdf.js). On mobile either omit
  pages or lazy-count with `react-native-pdf` — prefer omitting in v1.
- Tap → open `react-native-pdf` fullscreen with `source={{ uri: attachment.url, cache: true }}`.
- "Save file": download via RNFS/`react-native-blob-util` or use the authenticated
  `.../attachment` stream endpoint when the signed URL has expired.

### 3.5 Images

- Bubble: `<Image source={{ uri: attachment.cover_url ?? attachment.url }}>` constrained
  (`maxWidth 260, maxHeight 300, resizeMode cover`); tap → `react-native-image-viewing`.
- Optional client-side resize before upload with `react-native-image-resizer` to speed
  uploads — backend thumbnailing already handles the display side, so this is optional.

---

## 4. Realtime interplay (already documented in CHAT.md)

- `MessageSent` may arrive **without** `attachment.url` for large files — render the
  `attachment_loading` placeholder; the URL fills in on the next fetch or
  `MessageUpdated`.
- `MessageUpdated` = full message replacement — swap it into the cache and the PDF
  cover/compressed size appear automatically (that's how the web does it; nothing
  extra to build).
- Voice `played` receipts flip sender-side mic blue — driven by `MessagePlayed` event
  already wired in `use-conversation-channel`.

---

## 5. Batches

| Batch | Scope | Done when |
|---|---|---|
| AT1 | Images: pick (camera/gallery), upload, bubble thumb, lightbox | Send & receive photos with zoom view |
| AT2 | Voice: record m4a (hold-to-record, cancel), upload w/ duration, playback + played receipt | Voice notes round-trip on two devices, blue-mic state syncs |
| AT3 | PDF/documents: document picker, bubble card (cover/meta), fullscreen viewer, download | PDFs show cover + compress-size label, open in viewer |
| AT4 | Polish: upload progress indicator, failed-upload retry, per-type error states, permission-denied flows, i18n en/fr/ar | Checklist green on iOS + Android |

Depends on: Chat M1–M2 (text chat + realtime receipts already working — which you have).
