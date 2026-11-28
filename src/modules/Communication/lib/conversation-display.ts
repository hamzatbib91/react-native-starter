import type { Conversation, ConversationParticipantUser } from '../types/conversation.types';

/** Resolve the display title: peer name for direct chats, group name otherwise. */
export const conversationTitle = (
  conversation: Conversation,
  currentUserId?: number,
): string => {
  if (conversation.name) {
    return conversation.name;
  }
  if (conversation.type === 'direct') {
    const peer = conversation.participants?.find((p) => p.user_id !== currentUserId);
    return peer?.user?.name ?? 'Conversation';
  }
  return 'Group';
};

/** Peer user object in a direct conversation. */
export const directPeer = (
  conversation: Conversation,
  currentUserId?: number,
): ConversationParticipantUser | undefined =>
  conversation.participants?.find((p) => p.user_id !== currentUserId)?.user;

/** WhatsApp-style preview line for the inbox list. */
export const conversationPreview = (conversation: Conversation): string => {
  const latest = conversation.messages?.[0];
  if (!latest) {
    return '';
  }
  if (latest.is_deleted) {
    return 'This message was deleted';
  }
  if (!latest.body) {
    return '📎 Attachment';
  }
  return latest.body;
};

export const initialsOf = (name: string): string =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

export const AVATAR_COLORS = ['#7C3AED', '#2563eb', '#0891b2', '#16a34a', '#ea580c', '#db2777'];

export const avatarColorFor = (id: number): string => AVATAR_COLORS[id % AVATAR_COLORS.length];

/** Format a timestamp as WhatsApp inbox time: HH:mm today, weekday this week, date otherwise. */
export const formatInboxTime = (iso?: string | null): string => {
  if (!iso) {
    return '';
  }
  const date = new Date(iso);
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) {
    return `${`${date.getHours()}`.padStart(2, '0')}:${`${date.getMinutes()}`.padStart(2, '0')}`;
  }
  const diffDays = Math.floor((now.getTime() - date.getTime()) / 86400000);
  if (diffDays < 7) {
    return date.toLocaleDateString(undefined, { weekday: 'short' });
  }
  return date.toLocaleDateString(undefined, { day: '2-digit', month: '2-digit', year: 'numeric' });
};

export const formatMessageTime = (iso?: string | null): string => {
  if (!iso) {
    return '';
  }
  const date = new Date(iso);
  return `${`${date.getHours()}`.padStart(2, '0')}:${`${date.getMinutes()}`.padStart(2, '0')}`;
};
