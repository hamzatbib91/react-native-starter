import { useEffect, useRef, useState, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getEcho } from '../lib/echo';
import { messagesKey, upsertMessageInCache } from './use-messages';
import { QUERY_CONVERSATIONS_KEY } from '../constants/query.constant';
import { messageRepository } from '../repositories/message-repository';
import type { Message } from '../types/message.types';

interface MessagesReadPayload {
  conversation_id: number;
  user_id: number;
  message_ids: number[];
  read_at: string;
}

interface MessagesDeliveredPayload {
  conversation_id: number;
  user_id: number;
  message_ids: number[];
  delivered_at: string;
}

interface TypingPayload {
  conversation_id: number;
  user_id: number;
  user_name: string;
  is_typing: boolean;
  kind?: string;
}

interface TypingState {
  userId: number;
  userName: string;
  kind?: string;
}

export interface ConversationChannelHandlers {
  onTyping?: (typing: TypingState | null) => void;
  isThreadFocused?: () => boolean;
}

/** Patch receipts (delivered/read) onto cached messages. */
function patchReceipts(
  pages: { data: Message[] }[],
  messageIds: number[],
  userId: number,
  field: 'delivered_at' | 'read_at',
  at: string,
): { data: Message[] }[] {
  return pages.map((page) => ({
    ...page,
    data: page.data.map((message) => {
      if (!messageIds.includes(message.id)) {
        return message;
      }
      const readBy = message.read_by ?? [];
      const idx = readBy.findIndex((r) => r.user_id === userId);
      const entry = idx >= 0 ? { ...readBy[idx], [field]: at } : { user_id: userId, [field]: at };
      const next = idx >= 0 ? readBy.map((r, i) => (i === idx ? entry : r)) : [...readBy, entry];
      return { ...message, read_by: next };
    }),
  }));
}

/**
 * Subscribe to `private-chat.conversation.{id}` for the mounted thread.
 * Upserts incoming messages, patches receipts, exposes typing state,
 * and queues delivered receipts back to the REST API.
 */
export function useConversationChannel(
  conversationId: number,
  currentUserId: number | undefined,
  handlers?: ConversationChannelHandlers,
) {
  const queryClient = useQueryClient();
  const [typingUser, setTypingUser] = useState<TypingState | null>(null);
  const typingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deliveredQueue = useRef<number[]>([]);
  const flushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  const flushDelivered = useCallback(() => {
    const ids = deliveredQueue.current;
    if (ids.length === 0) {
      return;
    }
    deliveredQueue.current = [];
    void messageRepository.markDelivered(ids).catch(() => undefined);
  }, []);

  const queueDelivered = useCallback(
    (messageId: number) => {
      deliveredQueue.current.push(messageId);
      if (flushTimer.current) {
        clearTimeout(flushTimer.current);
      }
      flushTimer.current = setTimeout(flushDelivered, 400);
    },
    [flushDelivered],
  );

  useEffect(() => {
    if (!conversationId || conversationId <= 0) {
      return undefined;
    }
    const echo = getEcho();
    const channelName = `chat.conversation.${conversationId}`;
    const channel = echo.private(channelName);

    // Diagnostics while verifying realtime end-to-end.
    (channel as unknown as { bind?: (e: string, cb: (d?: unknown) => void) => void }).bind?.(
      'pusher:subscription_succeeded',
      () => console.log('[echo] subscribed:', channelName),
    );
    (channel as unknown as { bind?: (e: string, cb: (d?: unknown) => void) => void }).bind?.(
      'pusher:subscription_error',
      (err) => console.warn('[echo] subscription ERROR:', channelName, JSON.stringify(err)),
    );

    const upsert = (message: Message) => {
      queryClient.setQueryData<{ pages: { data: Message[] }[]; pageParams: unknown[] }>(
        messagesKey(conversationId),
        (old) => (old ? { ...old, pages: upsertMessageInCache(old.pages, message) } : old),
      );
    };

    const onMessageSent = (payload: { id: number; conversation_id: number; sender_id: number; message?: Message }) => {
      const message = payload.message ?? (payload as unknown as Message);
      if (!message || !message.id) {
        return;
      }
      upsert(message);
      queryClient.invalidateQueries({ queryKey: [QUERY_CONVERSATIONS_KEY] });
      if (message.sender_id !== currentUserId) {
        queueDelivered(message.id);
      }
    };

    const onMessageUpdated = (payload: { message: Message }) => {
      if (payload.message) {
        upsert(payload.message);
      }
    };

    const onMessagesRead = (payload: MessagesReadPayload) => {
      queryClient.setQueryData<{ pages: { data: Message[] }[]; pageParams: unknown[] }>(
        messagesKey(conversationId),
        (old) =>
          old
            ? { ...old, pages: patchReceipts(old.pages, payload.message_ids, payload.user_id, 'read_at', payload.read_at) }
            : old,
      );
    };

    const onMessagesDelivered = (payload: MessagesDeliveredPayload) => {
      queryClient.setQueryData<{ pages: { data: Message[] }[]; pageParams: unknown[] }>(
        messagesKey(conversationId),
        (old) =>
          old
            ? { ...old, pages: patchReceipts(old.pages, payload.message_ids, payload.user_id, 'delivered_at', payload.delivered_at) }
            : old,
      );
    };

    const onUserTyping = (payload: TypingPayload) => {
      if (payload.user_id === currentUserId) {
        return;
      }
      if (typingTimeout.current) {
        clearTimeout(typingTimeout.current);
      }
      if (payload.is_typing) {
        const state: TypingState = { userId: payload.user_id, userName: payload.user_name, kind: payload.kind };
        setTypingUser(state);
        handlersRef.current?.onTyping?.(state);
        typingTimeout.current = setTimeout(() => {
          setTypingUser(null);
          handlersRef.current?.onTyping?.(null);
        }, 4000);
      } else {
        setTypingUser(null);
        handlersRef.current?.onTyping?.(null);
      }
    };

    // Subscribe to both bare and dotted broadcast names (web parity).
    for (const event of [
      'MessageSent',
      '.MessageSent',
      '.communication.MessageSent',
    ]) {
      channel.listen(event, onMessageSent);
    }
    for (const event of ['MessageUpdated', '.MessageUpdated']) {
      channel.listen(event, onMessageUpdated);
    }
    for (const event of ['MessagesRead', '.MessagesRead']) {
      channel.listen(event, onMessagesRead);
    }
    for (const event of ['MessagesDelivered', '.MessagesDelivered']) {
      channel.listen(event, onMessagesDelivered);
    }
    for (const event of ['UserTyping', '.UserTyping']) {
      channel.listen(event, onUserTyping);
    }

    return () => {
      echo.leave(channelName);
      flushDelivered();
      if (flushTimer.current) {
        clearTimeout(flushTimer.current);
      }
      if (typingTimeout.current) {
        clearTimeout(typingTimeout.current);
      }
    };
  }, [conversationId, currentUserId, queryClient, queueDelivered, flushDelivered]);

  return { typingUser };
}
