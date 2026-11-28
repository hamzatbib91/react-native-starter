import React, { useEffect } from 'react';
import { AppState } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/modules/Auth/stores/auth.store';
import { getEcho, reconnectEcho, disconnectEcho } from '@/modules/Communication/lib/echo';
import { QUERY_CONVERSATIONS_KEY, QUERY_MESSAGES_KEY } from '@/modules/Communication/constants/query.constant';
import { usePresenceStore, type PresenceMember } from './presence.store';

/**
 * App-level realtime manager: creates the shared Echo instance once authenticated,
 * disconnects when the app is backgrounded (phones kill sockets aggressively),
 * and re-syncs conversation queries on reconnect — REST stays the source of truth.
 */
export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const status = useAuthStore((state) => state.status);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (status !== 'authenticated') {
      disconnectEcho();
      usePresenceStore.getState().reset();
      return undefined;
    }

    const connect = () => {
      const echo = getEcho();

      // Join the global presence channel — THIS is what makes the user appear
      // online to others instantly, and offline within seconds of the socket
      // dying (app closed/killed), exactly like the web. Without it mobile
      // users only have the 120s REST fallback.
      const channel = echo.join('presence-chat') as unknown as {
        here: (cb: (members: PresenceMember[]) => void) => void;
        joining: (cb: (member: PresenceMember) => void) => void;
        leaving: (cb: (member: PresenceMember) => void) => void;
      };
      channel.here((members) => usePresenceStore.getState().setHere(members));
      channel.joining((member) => usePresenceStore.getState().setJoining(member));
      channel.leaving((member) => usePresenceStore.getState().setLeaving(member));
    };

    connect();

    // NOTE: never disconnect on background/inactive — iOS fires 'inactive' for
    // the notification shade, app switcher, etc., and destroying the instance
    // orphans every channel subscription. pusher-js reconnects by itself; on
    // foreground we just nudge it and catch up via REST.
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        reconnectEcho();
        // Catch up on anything missed while the socket was dead — inbox AND open threads.
        void queryClient.invalidateQueries({ queryKey: [QUERY_CONVERSATIONS_KEY] });
        void queryClient.invalidateQueries({ queryKey: [QUERY_MESSAGES_KEY] });
      }
    });

    return () => {
      subscription.remove();
    };
  }, [status, queryClient]);

  return <>{children}</>;
}

export default RealtimeProvider;
