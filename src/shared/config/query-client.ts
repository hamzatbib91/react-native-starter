import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient } from '@tanstack/react-query';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import type { PersistQueryClientOptions } from '@tanstack/react-query-persist-client';
import { QUERY_CONVERSATIONS_KEY, QUERY_MESSAGES_KEY } from '@/modules/Communication/constants/query.constant';
import { QUERY_CALENDAR_FEED_KEY } from '@/modules/Scheduling/constants/query.constant';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Cache keys worth persisting — everything else stays memory-only. */
const PERSISTED_KEYS = new Set([
  QUERY_CONVERSATIONS_KEY,
  QUERY_MESSAGES_KEY,
  QUERY_CALENDAR_FEED_KEY,
]);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // WhatsApp-style: data stays fresh for a while so navigating back doesn't
      // refetch; the socket carries live deltas in between.
      staleTime: 30_000,
      gcTime: DAY_MS,
      retry: 1,
      refetchOnReconnect: true,
    },
  },
});

export const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'escooly-query-cache',
});

export const persistOptions: Omit<PersistQueryClientOptions, 'queryClient'> = {
  persister: asyncStoragePersister,
  maxAge: DAY_MS,
  // Bump when the cached shapes change incompatibly.
  buster: 'v1',
  dehydrateOptions: {
    shouldDehydrateQuery: (query) =>
      query.state.status === 'success' && PERSISTED_KEYS.has(String(query.queryKey[0])),
  },
};
