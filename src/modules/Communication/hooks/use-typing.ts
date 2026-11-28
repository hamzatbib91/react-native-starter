import { useCallback, useRef } from 'react';
import { messageRepository } from '../repositories/message-repository';

/** Throttled typing notifier — mirrors web behaviour (~1 event / 2s). */
export function useTyping(conversationId: number) {
  const lastSentAt = useRef(0);

  return useCallback(
    (isTyping: boolean, kind: 'text' | 'voice' = 'text') => {
      const now = Date.now();
      if (isTyping && now - lastSentAt.current < 2000) {
        return;
      }
      lastSentAt.current = now;
      void messageRepository.typing(conversationId, isTyping, kind).catch(() => undefined);
    },
    [conversationId],
  );
}
