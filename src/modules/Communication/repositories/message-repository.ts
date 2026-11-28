import apiClient from '@/shared/config/api-client';
import { COMMUNICATION_ENDPOINTS } from '../constants/api-routes.constant';
import type { Message, SendMessagePayload } from '../types/message.types';

interface MessagesPage {
  data: Message[];
  /** Cursor for the next OLDER page — pass back as `?cursor=`. */
  next_cursor?: string | null;
  prev_cursor?: string | null;
}

const path = (
  template: string,
  vars: Record<string, number | string>,
): string =>
  Object.entries(vars).reduce(
    (acc, [key, value]) => acc.replace(`{${key}}`, String(value)),
    template,
  );

export class MessageRepository {
  /** Cursor-paginated history — newest first. Pass `next_cursor` back as `cursor`. */
  async index(conversationId: number, cursor?: string): Promise<MessagesPage> {
    const response = await apiClient.get<MessagesPage>(
      path(COMMUNICATION_ENDPOINTS.MESSAGES.INDEX, { conversationId }),
      { params: cursor ? { cursor } : undefined },
    );
    return response.data;
  }

  async send(conversationId: number, payload: SendMessagePayload): Promise<Message> {
    const response = await apiClient.post<{ data: Message }>(
      path(COMMUNICATION_ENDPOINTS.MESSAGES.STORE, { conversationId }),
      payload,
    );
    return response.data.data;
  }

  async edit(conversationId: number, messageId: number, body: string): Promise<Message> {
    const response = await apiClient.patch<{ data: Message }>(
      path(COMMUNICATION_ENDPOINTS.MESSAGES.UPDATE, { conversationId, messageId }),
      { body },
    );
    return response.data.data;
  }

  async remove(conversationId: number, messageId: number): Promise<void> {
    await apiClient.delete(
      path(COMMUNICATION_ENDPOINTS.MESSAGES.DESTROY, { conversationId, messageId }),
    );
  }

  async markRead(messageIds: number[]): Promise<void> {
    await apiClient.post(COMMUNICATION_ENDPOINTS.MESSAGES.READ, { message_ids: messageIds });
  }

  async markDelivered(messageIds: number[]): Promise<void> {
    await apiClient.post(COMMUNICATION_ENDPOINTS.MESSAGES.DELIVERED, { message_ids: messageIds });
  }

  async react(conversationId: number, messageId: number, emoji: string): Promise<void> {
    await apiClient.put(
      path(COMMUNICATION_ENDPOINTS.MESSAGES.REACTION, { conversationId, messageId }),
      { emoji },
    );
  }

  async markPlayed(conversationId: number, messageId: number): Promise<void> {
    await apiClient.post(
      path(COMMUNICATION_ENDPOINTS.MESSAGES.PLAYED, { conversationId, messageId }),
    );
  }

  async typing(conversationId: number, isTyping: boolean, kind: 'text' | 'voice' = 'text'): Promise<void> {
    await apiClient.post(
      path(COMMUNICATION_ENDPOINTS.MESSAGES.TYPING, { conversationId }),
      { is_typing: isTyping, kind },
    );
  }
}

export const messageRepository = new MessageRepository();
