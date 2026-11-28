import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Check, CheckCheck, Clock, AlertCircle } from 'lucide-react-native';
import { formatMessageTime } from '../../lib/conversation-display';
import type { Message } from '../../types/message.types';
import { MessageAttachmentView } from './message-attachment';

interface MessageBubbleProps {
  message: Message;
  isMine: boolean;
  showSender: boolean;
  onLongPress?: (message: Message) => void;
  onFirstPlay?: (message: Message) => void;
}

function Ticks({ message }: { message: Message }) {
  if (message.failed) {
    return <AlertCircle size={14} color="#dc2626" />;
  }
  if (message.pending) {
    return <Clock size={14} color="rgba(255,255,255,0.6)" />;
  }
  const read = message.read_by?.some((r) => r.read_at);
  const delivered = message.read_by?.some((r) => r.delivered_at);
  if (read) {
    return <CheckCheck size={15} color="#53bdeb" />;
  }
  if (delivered) {
    return <CheckCheck size={15} color="rgba(255,255,255,0.65)" />;
  }
  return <Check size={15} color="rgba(255,255,255,0.65)" />;
}

export function MessageBubble({ message, isMine, showSender, onLongPress, onFirstPlay }: MessageBubbleProps) {
  if (message.is_deleted) {
    return (
      <View className={`mb-1 max-w-[80%] ${isMine ? 'self-end' : 'self-start'}`}>
        <View
          className="rounded-2xl px-3 py-2 border border-border"
          style={{
            backgroundColor: isMine ? '#7C3AED' : '#ffffff',
            opacity: 0.6,
            borderBottomRightRadius: isMine ? 4 : 16,
            borderBottomLeftRadius: isMine ? 16 : 4,
          }}
        >
          <Text className="text-sm italic" style={{ color: isMine ? 'rgba(255,255,255,0.75)' : '#71717a' }}>
            This message was deleted
          </Text>
        </View>
      </View>
    );
  }

  return (
    <Pressable
      className={`mb-1.5 max-w-[80%] ${isMine ? 'self-end' : 'self-start'}`}
      onLongPress={() => onLongPress?.(message)}
      delayLongPress={250}
    >
      <View
        className="rounded-2xl px-3 py-2"
        style={{
          backgroundColor: isMine ? '#7C3AED' : '#ffffff',
          borderBottomRightRadius: isMine ? 4 : 16,
          borderBottomLeftRadius: isMine ? 16 : 4,
          shadowColor: '#000',
          shadowOpacity: 0.06,
          shadowRadius: 4,
          shadowOffset: { width: 0, height: 1 },
          elevation: 1,
        }}
      >
        {!isMine && showSender && message.sender?.name ? (
          <Text className="text-xs font-semibold mb-0.5" style={{ color: '#7c3aed' }}>
            {message.sender.name}
          </Text>
        ) : null}

        {message.reply_to ? (
          <View className="rounded-lg px-2 py-1 mb-1 border-l-2" style={{ backgroundColor: 'rgba(0,0,0,0.06)', borderLeftColor: '#7c3aed' }}>
            <Text className="text-xs font-medium" style={{ color: isMine ? 'rgba(255,255,255,0.85)' : '#7c3aed' }}>
              {message.reply_to.sender?.name ?? ''}
            </Text>
            <Text className="text-xs" numberOfLines={1} style={{ color: isMine ? 'rgba(255,255,255,0.7)' : '#71717a' }}>
              {message.reply_to.is_deleted ? 'This message was deleted' : (message.reply_to.body ?? '📎 Attachment')}
            </Text>
          </View>
        ) : null}

        {message.is_forwarded ? (
          <Text className="text-xs italic mb-0.5" style={{ color: isMine ? 'rgba(255,255,255,0.7)' : '#71717a' }}>
            Forwarded
          </Text>
        ) : null}

        {message.type !== 'text' ? (
          <MessageAttachmentView
            message={message}
            isMine={isMine}
            onFirstPlay={isMine ? undefined : () => onFirstPlay?.(message)}
          />
        ) : null}

        {message.body ? (
          <Text className="text-[15px] leading-5" style={{ color: isMine ? '#ffffff' : '#18181b' }}>
            {message.body}
          </Text>
        ) : null}

        <View className="flex-row items-center justify-end mt-0.5">
          {message.is_edited ? (
            <Text className="text-[10px] mr-1" style={{ color: isMine ? 'rgba(255,255,255,0.6)' : '#a1a1aa' }}>
              edited
            </Text>
          ) : null}
          <Text className="text-[10px] mr-1" style={{ color: isMine ? 'rgba(255,255,255,0.6)' : '#a1a1aa' }}>
            {formatMessageTime(message.created_at)}
          </Text>
          {isMine ? <Ticks message={message} /> : null}
        </View>
      </View>

      {/* WhatsApp-style reaction badge overlapping the bubble's bottom edge */}
      {message.reactions_summary && message.reactions_summary.length > 0 ? (
        <View
          className="flex-row absolute"
          style={{
            bottom: -9,
            [isMine ? 'left' : 'right']: 10,
            zIndex: 10,
          }}
        >
          {message.reactions_summary.map((reaction) => (
            <View
              key={reaction.emoji}
              className="flex-row items-center rounded-full px-1.5 mr-1"
              style={{
                backgroundColor: '#ffffff',
                height: 20,
                borderWidth: 1,
                borderColor: '#e4e4e7',
                shadowColor: '#000',
                shadowOpacity: 0.12,
                shadowRadius: 3,
                shadowOffset: { width: 0, height: 1 },
                elevation: 2,
              }}
            >
              <Text style={{ fontSize: 11, lineHeight: 14 }}>
                {reaction.emoji}
                {reaction.count > 1 ? (
                  <Text style={{ fontSize: 10, color: '#71717a', fontWeight: '600' }}> {reaction.count}</Text>
                ) : null}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Pressable>
  );
}
