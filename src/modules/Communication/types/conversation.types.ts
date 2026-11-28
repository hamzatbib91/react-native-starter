export type ConversationType = 'direct' | 'group' | 'school' | 'class';

export type ParticipantRole = 'admin' | 'member';

export interface ConversationParticipantUser {
  id: number;
  name: string;
  email: string;
  first_name?: string;
  last_name?: string;
  /** REST presence fallback — true when seen within the last 120s. */
  is_online?: boolean;
  last_seen_at?: string | null;
  avatar?: { original_url: string; thumbnail_url?: string | null } | null;
}

export interface ConversationParticipant {
  id: number;
  conversation_id: number;
  user_id: number;
  role: ParticipantRole;
  joined_at: string;
  last_read_at?: string | null;
  muted_at?: string | null;
  archived_at?: string | null;
  pinned_at?: string | null;
  cleared_at?: string | null;
  user?: ConversationParticipantUser;
}

export interface ConversationMessagePreview {
  id: number;
  conversation_id: number;
  sender_id: number;
  body: string | null;
  attachment_path: string | null;
  created_at: string;
  is_deleted?: boolean;
  type?: string;
  read_by?: { user_id: number; read_at?: string | null; delivered_at?: string | null }[];
}

export interface Conversation {
  id: number;
  /** null for direct conversations */
  name: string | null;
  type: ConversationType;
  created_by: number;
  school_id: number | null;
  classe_id: number | null;
  unread_count?: number;
  last_message_at?: string | null;
  participants?: ConversationParticipant[];
  /** Only the latest visible message is eager-loaded on the list endpoint. */
  messages?: ConversationMessagePreview[];
  created_at?: string;
  updated_at?: string;
}
