import apiClient from '@/shared/config/api-client';
import { COMMUNICATION_ENDPOINTS } from '../constants/api-routes.constant';
import type { Conversation } from '../types/conversation.types';
import type { ConversationParticipantUser } from '../types/conversation.types';

interface PaginatedResponse<T> {
  data: T[];
  meta?: { current_page?: number; last_page?: number; total?: number };
}

const withId = (endpoint: string, id: number | string): string =>
  endpoint.replace('{id}', String(id));

export class ConversationRepository {
  async index(): Promise<Conversation[]> {
    const response = await apiClient.get<PaginatedResponse<Conversation>>(
      COMMUNICATION_ENDPOINTS.CONVERSATIONS.INDEX,
    );
    return response.data.data;
  }

  async show(id: number | string): Promise<Conversation> {
    const response = await apiClient.get<{ data: Conversation }>(
      withId(COMMUNICATION_ENDPOINTS.CONVERSATIONS.SHOW, id),
    );
    return response.data.data;
  }

  async startDirect(userId: number): Promise<Conversation> {
    const response = await apiClient.post<{ data: Conversation }>(
      COMMUNICATION_ENDPOINTS.CONVERSATIONS.START_DIRECT,
      { user_id: userId },
    );
    return response.data.data;
  }

  async contacts(): Promise<ConversationParticipantUser[]> {
    const response = await apiClient.get<{ data: ConversationParticipantUser[] }>(
      COMMUNICATION_ENDPOINTS.CONVERSATIONS.CONTACTS,
    );
    return response.data.data;
  }

  async updatePreferences(
    id: number | string,
    prefs: { muted?: boolean; archived?: boolean; pinned?: boolean },
  ): Promise<void> {
    await apiClient.patch(withId(COMMUNICATION_ENDPOINTS.CONVERSATIONS.PREFERENCES, id), prefs);
  }
}

export const conversationRepository = new ConversationRepository();
