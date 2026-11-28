import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/modules/Auth/stores/auth.store';
import { messageRepository } from '../repositories/message-repository';
import { QUERY_MESSAGES_KEY } from '../constants/query.constant';
import type { Message, SendMessagePayload } from '../types/message.types';

export const messagesKey = (conversationId: number) => [QUERY_MESSAGES_KEY, conversationId];

/** Insert/replace a message in the cached pages (newest-first pages). */
export const upsertMessageInCache = (
  pages: { data: Message[] }[],
  message: Message,
): { data: Message[] }[] => {
  // Optimistic swap: replace pending copy with the same client_id.
  let swapped = false;
  const mapped = pages.map((page) => ({
    ...page,
    data: page.data.map((existing) => {
      if (existing.id === message.id) {
        swapped = true;
        return { ...existing, ...message };
      }
      if (message.client_id && existing.client_id === message.client_id) {
        swapped = true;
        return { ...message, pending: false };
      }
      return existing;
    }),
  }));
  if (swapped) {
    return mapped;
  }
  if (mapped.length === 0) {
    return [{ data: [message] }];
  }
  // Newest message goes at the head of the first page.
  const [first, ...rest] = mapped;
  return [{ ...first, data: [message, ...first.data] }, ...rest];
};

export function useMessages(conversationId: number) {
  return useInfiniteQuery({
    queryKey: messagesKey(conversationId),
    queryFn: ({ pageParam }) => messageRepository.index(conversationId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    enabled: conversationId > 0,
  });
}

export function useSendMessage(conversationId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SendMessagePayload) => messageRepository.send(conversationId, payload),
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: messagesKey(conversationId) });
      const optimistic: Message = {
        id: -Date.now(),
        conversation_id: conversationId,
        sender_id: useAuthStore.getState().user?.id ?? 0,
        body: payload.body ?? null,
        type: payload.type ?? 'text',
        client_id: payload.client_id,
        reply_to_id: payload.reply_to_id,
        created_at: new Date().toISOString(),
        pending: true,
        ...(payload.file
          ? {
              attachment_loading: payload.type ?? 'file',
              local_uri: payload.file.uri,
              attachment: {
                type: payload.type ?? 'file',
                url: '',
                name: payload.file.name ?? 'file',
                mime: payload.file.type ?? '',
                size: 0,
                duration_ms: payload.duration_ms ?? null,
              },
            }
          : {}),
      };
      queryClient.setQueryData<{ pages: { data: Message[] }[]; pageParams: unknown[] }>(
        messagesKey(conversationId),
        (old) =>
          old
            ? { ...old, pages: upsertMessageInCache(old.pages, optimistic) }
            : { pages: [{ data: [optimistic] }], pageParams: [undefined] },
      );
      return { optimistic };
    },
    onSuccess: (message, _payload, context) => {
      const serverMessage = { ...message, client_id: context?.optimistic.client_id };
      queryClient.setQueryData<{ pages: { data: Message[] }[]; pageParams: unknown[] }>(
        messagesKey(conversationId),
        (old) =>
          old
            ? { ...old, pages: upsertMessageInCache(old.pages, serverMessage) }
            : old,
      );
    },
    onError: (_error, _payload, context) => {
      if (!context) {
        return;
      }
      queryClient.setQueryData<{ pages: { data: Message[] }[]; pageParams: unknown[] }>(
        messagesKey(conversationId),
        (old) =>
          old
            ? {
                ...old,
                pages: old.pages.map((page) => ({
                  ...page,
                  data: page.data.map((m) =>
                    m.client_id === context.optimistic.client_id ? { ...m, pending: false, failed: true } : m,
                  ),
                })),
              }
            : old,
      );
    },
  });
}
