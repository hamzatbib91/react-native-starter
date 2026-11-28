import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { CheckCheck, Check } from 'lucide-react-native';
import {
  conversationTitle,
  conversationPreview,
  initialsOf,
  avatarColorFor,
  formatInboxTime,
} from '../../lib/conversation-display';
import type { Conversation } from '../../types/conversation.types';
import { usePresenceStore } from '@/shared/realtime/presence.store';

interface ConversationListItemProps {
  conversation: Conversation;
  currentUserId?: number;
  onPress: () => void;
}

export function ConversationListItem({ conversation, currentUserId, onPress }: ConversationListItemProps) {
  const title = conversationTitle(conversation, currentUserId);
  const preview = conversationPreview(conversation);
  const latest = conversation.messages?.[0];
  const unread = conversation.unread_count ?? 0;
  const isPeerDirect = conversation.type === 'direct';
  const peer = isPeerDirect ? conversation.participants?.find((p) => p.user_id !== currentUserId) : undefined;
  const members = usePresenceStore((state) => state.members);
  const online = (peer?.user?.id != null && members[peer.user.id] != null) || peer?.user?.is_online;

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center px-3.5 py-3 mb-2 rounded-2xl"
      style={({ pressed }) => ({
        backgroundColor: '#ffffff',
        opacity: pressed ? 0.92 : 1,
        shadowColor: '#000',
        shadowOpacity: 0.04,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
      })}
    >
      <View
        className="rounded-full items-center justify-center mr-3"
        style={{ width: 52, height: 52, backgroundColor: avatarColorFor(conversation.id) }}
      >
        <Text className="text-white font-semibold text-lg">{initialsOf(title)}</Text>
        {online ? (
          <View
            className="absolute rounded-full"
            style={{
              width: 13,
              height: 13,
              backgroundColor: '#22c55e',
              bottom: 0,
              right: 0,
              borderWidth: 2,
              borderColor: '#fff',
            }}
          />
        ) : null}
      </View>

      <View className="flex-1">
        <View className="flex-row items-center justify-between">
          <Text className="text-[16px] font-semibold flex-1 mr-2" numberOfLines={1} style={{ color: '#18181b' }}>
            {title}
          </Text>
          <Text
            className="text-xs"
            style={{ color: unread > 0 ? '#7C3AED' : '#a1a1aa', fontWeight: unread > 0 ? '600' : '400' }}
          >
            {formatInboxTime(conversation.last_message_at)}
          </Text>
        </View>

        <View className="flex-row items-center justify-between mt-0.5">
          <View className="flex-row items-center flex-1 mr-2">
            {latest && latest.sender_id === currentUserId ? (
              latest.read_by?.some((r) => r.read_at) ? (
                <CheckCheck size={16} color="#53bdeb" style={{ marginRight: 3 }} />
              ) : latest.read_by?.some((r) => r.delivered_at) ? (
                <CheckCheck size={16} color="#a1a1aa" style={{ marginRight: 3 }} />
              ) : (
                <Check size={16} color="#a1a1aa" style={{ marginRight: 3 }} />
              )
            ) : null}
            <Text className="text-sm flex-1" numberOfLines={1} style={{ color: unread > 0 ? '#3f3f46' : '#71717a', fontWeight: unread > 0 ? '500' : '400' }}>
              {preview}
            </Text>
          </View>
          {unread > 0 ? (
            <View className="rounded-full items-center justify-center" style={{ minWidth: 20, height: 20, backgroundColor: '#7C3AED', paddingHorizontal: 5 }}>
              <Text className="text-white text-xs font-bold">{unread > 99 ? '99+' : unread}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
