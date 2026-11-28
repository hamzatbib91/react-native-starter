import { useMutation, useQueryClient } from '@tanstack/react-query';
import { messageRepository } from '../repositories/message-repository';
import { messagesKey, upsertMessageInCache } from './use-messages';
import type { Message } from '../types/message.types';

export function useEditMessage(conversationId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ messageId, body }: { messageId: number; body: string }) =>
      messageRepository.edit(conversationId, messageId, body),
    onSuccess: (message) => {
      queryClient.setQueryData<{ pages: { data: Message[] }[]; pageParams: unknown[] }>(
        messagesKey(conversationId),
        (old) => (old ? { ...old, pages: upsertMessageInCache(old.pages, message) } : old),
      );
    },
  });
}

export function useDeleteMessage(conversationId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (messageId: number) => messageRepository.remove(conversationId, messageId),
    onSuccess: (_result, messageId) => {
      // Optimistic tombstone; the socket MessageUpdated delivers the canonical row.
      queryClient.setQueryData<{ pages: { data: Message[] }[]; pageParams: unknown[] }>(
        messagesKey(conversationId),
        (old) =>
          old
            ? {
                ...old,
                pages: old.pages.map((page) => ({
                  ...page,
                  data: page.data.map((m) =>
                    m.id === messageId ? { ...m, is_deleted: true, body: null } : m,
                  ),
                })),
              }
            : old,
      );
    },
  });
}

export function useReactToMessage(conversationId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ messageId, emoji }: { messageId: number; emoji: string }) =>
      messageRepository.react(conversationId, messageId, emoji),
    onSettled: () => {
      // reactions_summary comes back via socket MessageUpdated — just refetch cheaply.
      void queryClient.invalidateQueries({ queryKey: messagesKey(conversationId) });
    },
  });
}
