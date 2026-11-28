import Echo from 'laravel-echo';
import PusherImport from 'pusher-js';
import apiClient from '@/shared/config/api-client';
import { BACKEND_API_URL, REVERB_APP_KEY, REVERB_HOST, REVERB_PORT, REVERB_SCHEME } from '@/shared/constants';

// Metro/pusher-js interop: the react-native build exports a NAMED `Pusher`
// (module.exports.Pusher), node builds export the constructor directly.
const Pusher =
  (PusherImport as { Pusher?: unknown }).Pusher ??
  (PusherImport as { default?: unknown }).default ??
  PusherImport;

// laravel-echo/pusher-js expect a browser-ish global window in places.
(globalThis as { window?: unknown }).window = globalThis;
(globalThis as { Pusher?: unknown }).Pusher = Pusher;

interface ReverbConfig {
  key: string;
  host: string;
  port: number;
  secure: boolean;
}

/** Derive Reverb host config from the API URL when env overrides are absent. */
const reverbConfig = (): ReverbConfig => {
  // RN's URL polyfill doesn't implement .hostname — parse manually.
  const match = BACKEND_API_URL.match(/^[a-z]+:\/\/([^/:]+)/i);
  return {
    key: REVERB_APP_KEY,
    host: REVERB_HOST ?? match?.[1] ?? 'localhost',
    port: REVERB_PORT,
    secure: REVERB_SCHEME === 'https',
  };
};

let echoInstance: Echo<'pusher'> | null = null;

/**
 * Shared Echo instance — one per app session.
 * Reverb speaks the pusher protocol, so broadcaster 'pusher' is correct here.
 * Channel auth goes through POST /broadcasting/auth with Bearer token attached.
 */
export function getEcho(): Echo<'pusher'> {
  if (echoInstance) {
    return echoInstance;
  }
  const config = reverbConfig();
  echoInstance = new Echo({
    broadcaster: 'pusher',
    Pusher: Pusher as never,
    key: config.key,
    // pusher-js demands a cluster even for self-hosted Reverb — value is ignored.
    cluster: 'mt1',
    wsHost: config.host,
    wsPort: config.secure ? 443 : config.port,
    wssPort: 443,
    forceTLS: config.secure,
    disableStats: true,
    // pusher-js v8 registers its WebSocket transport under the name 'ws' ONLY —
    // there is no transport named 'wss' (TLS is controlled by forceTLS, not the
    // transport key). Filtering to ['wss'] leaves ZERO usable transports and the
    // socket never even opens. Verified empirically: ['wss'] never connects,
    // ['ws'] connects to wss:// production in both http and https configs.
    enabledTransports: ['ws'],
    authorizer: (channel: { name: string }) => ({
      authorize: (
        socketId: string,
        callback: (error: boolean | Error, authData: unknown) => void,
      ) => {
        apiClient
          .post('/broadcasting/auth', { socket_id: socketId, channel_name: channel.name })
          .then((res) => {
            console.log('[echo] auth ok for', channel.name);
            callback(false, res.data);
          })
          .catch((err: Error) => {
            console.warn('[echo] auth FAILED for', channel.name, JSON.stringify(err));
            callback(err, null);
          });
      },
    }),
  });
  // Diagnostics — visible in Metro logs while we verify realtime end-to-end.
  try {
    const pusher = (echoInstance as unknown as { connector?: { pusher?: {
      connection?: { bind?: (event: string, cb: (data?: unknown) => void) => void };
      bind?: (event: string, cb: (data?: unknown) => void) => void;
    } } }).connector?.pusher;
    pusher?.connection?.bind?.('state_change', (states) => {
      console.log('[echo] connection state:', (states as { current?: string })?.current);
    });
    pusher?.connection?.bind?.('error', (err) => {
      console.warn('[echo] connection error:', JSON.stringify(err));
    });
    pusher?.connection?.bind?.('connected', () => {
      console.log('[echo] connected');
    });
  } catch (e) {
    console.warn('[echo] diagnostics binding failed', e);
  }

  return echoInstance;
}

/**
 * Ask pusher-js to reconnect the SAME instance — its connection manager
 * re-subscribes every channel automatically, so nothing is orphaned.
 * Never destroy/recreate the instance for mere backgrounding.
 */
export function reconnectEcho(): void {
  if (!echoInstance) {
    getEcho();
    return;
  }
  try {
    const pusher = (echoInstance as unknown as { connector?: { pusher?: {
      connection?: { state?: string };
      connect?: () => void;
    } } }).connector?.pusher;
    const state = pusher?.connection?.state;
    console.log('[echo] foreground state:', state);
    if (state && state !== 'connected' && state !== 'connecting') {
      pusher?.connect?.();
    }
  } catch (e) {
    console.warn('[echo] reconnect check failed', e);
  }
}

export function disconnectEcho(): void {
  if (echoInstance) {
    echoInstance.disconnect();
    echoInstance = null;
  }
}
