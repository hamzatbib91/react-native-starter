import type { ConversationParticipantUser } from './conversation.types';

export type MessageType = 'text' | 'image' | 'file' | 'voice';

/** Attachment metadata sent by the backend. `url` is a signed URL (~2 h) — never persist it. */
export interface MessageAttachment {
  type: MessageType;
  url: string;
  name: string;
  mime: string;
  size: number;
  original_size?: number | null;
  cover_url?: string | null;
  duration_ms?: number | null;
}

/** One receipt on a message — delivered_at flips it to ✓✓ grey, read_at to blue. */
export interface MessageReadBy {
  user_id: number;
  name?: string | null;
  read_at?: string | null;
  delivered_at?: string | null;
  played_at?: string | null;
}

export interface ReactionSummary {
  emoji: string;
  count: number;
  users: { id: number; name: string }[];
}

/** Light version of a message embedded as a quote on replies. */
export interface MessageReplyTo {
  id: number;
  sender_id?: number;
  sender?: ConversationParticipantUser;
  body: string | null;
  type?: MessageType;
  attachment?: MessageAttachment | null;
  attachment_name?: string | null;
  attachment_mime?: string | null;
  is_deleted?: boolean;
}

export interface Message {
  id: number;
  conversation_id: number;
  sender_id: number;
  body: string | null;
  type?: MessageType;
  attachment?: MessageAttachment | null;
  attachment_path?: string | null;
  read_by?: MessageReadBy[];
  reply_to_id?: number | null;
  reply_to?: MessageReplyTo | null;
  is_edited?: boolean;
  edited_at?: string | null;
  /** Tombstone — body/attachment are gone; render a placeholder instead. */
  is_deleted?: boolean;
  is_forwarded?: boolean;
  reactions_summary?: ReactionSummary[];
  sender?: ConversationParticipantUser;
  created_at?: string;
  updated_at?: string;
  /** Client-only: stable key across optimistic → server message swap. */
  client_id?: string;
  /** Client-only: signed URL not yet available — show placeholder for this kind. */
  attachment_loading?: MessageType;
  /** Client-only: local send state. */
  pending?: boolean;
  failed?: boolean;
  /** Client-only: local file URI for instant preview before upload finishes. */
  local_uri?: string;
}

/** React Native file object — api-client converts it into multipart FormData. */
export interface RnFileUpload {
  uri: string;
  type?: string;
  name?: string;
}

export interface SendMessagePayload {
  body?: string;
  type?: MessageType;
  reply_to_id?: number;
  client_id?: string;
  file?: RnFileUpload;
  /** Voice notes only — measured on-device. */
  duration_ms?: number;
}

/* ---- WebSocket payloads (Reverb broadcasts) ---- */

export interface MessageSentPayload {
  id: number;
  conversation_id: number;
  sender_id: number;
  sender_name: string;
  body: string | null;
  type: MessageType;
  attachment?: MessageAttachment | null;
  created_at: string;
  message?: Message;
  client_id?: string;
}

export interface MessageUpdatedPayload {
  message: Message;
}

export interface MessagesReadPayload {
  conversation_id: number;
  user_id: number;
  message_ids: number[];
  read_at: string;
}

export interface MessagesDeliveredPayload {
  conversation_id: number;
  user_id: number;
  message_ids: number[];
  delivered_at: string;
}

export interface MessagePlayedPayload {
  conversation_id: number;
  user_id: number;
  message_ids: number[];
  played_at: string;
}

export interface UserTypingPayload {
  conversation_id: number;
  user_id: number;
  user_name: string;
  is_typing: boolean;
  kind?: 'text' | 'voice';
}
