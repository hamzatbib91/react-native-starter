export const COMMUNICATION_ENDPOINTS = {
  CONVERSATIONS: {
    INDEX: '/api/v1/conversations',
    SHOW: '/api/v1/conversations/{id}',
    START_DIRECT: '/api/v1/conversations/direct',
    CONTACTS: '/api/v1/conversations/contacts',
    PREFERENCES: '/api/v1/conversations/{id}/preferences',
    CLEAR: '/api/v1/conversations/{id}/clear',
  },
  MESSAGES: {
    INDEX: '/api/v1/conversations/{conversationId}/messages',
    STORE: '/api/v1/conversations/{conversationId}/messages',
    UPDATE: '/api/v1/conversations/{conversationId}/messages/{messageId}',
    DESTROY: '/api/v1/conversations/{conversationId}/messages/{messageId}',
    READ: '/api/v1/messages/read',
    DELIVERED: '/api/v1/messages/delivered',
    REACTION: '/api/v1/conversations/{conversationId}/messages/{messageId}/reaction',
    FORWARD: '/api/v1/conversations/{conversationId}/messages/{messageId}/forward',
    TYPING: '/api/v1/conversations/{conversationId}/typing',
    READERS: '/api/v1/conversations/{conversationId}/messages/{messageId}/readers',
    PLAYED: '/api/v1/conversations/{conversationId}/messages/{messageId}/played',
    ATTACHMENT: '/api/v1/conversations/{conversationId}/messages/{messageId}/attachment',
  },
} as const;
