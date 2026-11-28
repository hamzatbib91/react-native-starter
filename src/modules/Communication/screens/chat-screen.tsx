import React, { useCallback, useMemo, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Modal,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { ArrowLeft, X } from 'lucide-react-native';
import { useMessages, useSendMessage } from '../hooks/use-messages';
import { useConversationChannel } from '../hooks/use-conversation-channel';
import { useTyping } from '../hooks/use-typing';
import { useEditMessage, useDeleteMessage, useReactToMessage } from '../hooks/use-message-actions';
import { MessageBubble } from '../components/chat/message-bubble';
import { MessageComposer } from '../components/chat/message-composer';
import { initialsOf, avatarColorFor, conversationTitle } from '../lib/conversation-display';
import { useConversation } from '../hooks/use-conversations';
import { useAuthStore } from '@/modules/Auth/stores/auth.store';
import { usePresenceStore, presenceOf } from '@/shared/realtime/presence.store';
import { messageRepository } from '../repositories/message-repository';
import type { Message, MessageType, RnFileUpload } from '../types/message.types';
import type { ChatStackParamList } from '../types/navigation.type';

const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

type ChatRoute = RouteProp<ChatStackParamList, 'ChatThread'>;

export function ChatScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const route = useRoute<ChatRoute>();
  const { conversationId, title: initialTitle } = route.params;
  const user = useAuthStore((state) => state.user);

  const { data, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage } = useMessages(conversationId);
  const { data: conversation } = useConversation(conversationId);
  const sendMessage = useSendMessage(conversationId);
  const editMessage = useEditMessage(conversationId);
  const deleteMessage = useDeleteMessage(conversationId);
  const reactToMessage = useReactToMessage(conversationId);
  const notifyTyping = useTyping(conversationId);
  const { typingUser } = useConversationChannel(conversationId, user?.id);

  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [editing, setEditing] = useState<Message | null>(null);

  const messages = useMemo(
    () => data?.pages.flatMap((page) => page.data) ?? [],
    [data],
  );

  const title = conversation
    ? conversationTitle(conversation, user?.id)
    : initialTitle ?? '';

  const peer = conversation?.type === 'direct'
    ? conversation.participants?.find((p) => p.user_id !== user?.id)?.user
    : undefined;

  const members = usePresenceStore((state) => state.members);
  const peerPresence = presenceOf(members, peer?.id, {
    is_online: peer?.is_online,
    last_seen_at: (peer as { last_seen_at?: string | null } | undefined)?.last_seen_at,
  });

  // Mark incoming messages as read once loaded.
  useEffect(() => {
    if (!user?.id) {
      return;
    }
    const unreadIds = messages
      .filter((m) => m.sender_id !== user.id && !m.is_deleted && !(m.read_by ?? []).some((r) => r.user_id === user.id && r.read_at))
      .map((m) => m.id);
    if (unreadIds.length > 0) {
      void messageRepository.markRead(unreadIds).catch(() => undefined);
    }
  }, [messages, user?.id]);

  const handleSend = useCallback(
    (body: string) => {
      if (editing) {
        editMessage.mutate({ messageId: editing.id, body });
        setEditing(null);
        return;
      }
      sendMessage.mutate({
        body,
        type: 'text',
        reply_to_id: replyTo?.id,
        client_id: `${conversationId}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      });
      setReplyTo(null);
    },
    [sendMessage, editMessage, editing, replyTo, conversationId],
  );

  const handleSendFile = useCallback(
    (file: RnFileUpload, type: MessageType, durationMs?: number) => {
      sendMessage.mutate({
        file,
        type,
        duration_ms: durationMs,
        reply_to_id: replyTo?.id,
        client_id: `${conversationId}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      });
      setReplyTo(null);
    },
    [sendMessage, replyTo, conversationId],
  );

  const handleFirstPlay = useCallback(
    (message: Message) => {
      void messageRepository.markPlayed(conversationId, message.id).catch(() => undefined);
    },
    [conversationId],
  );

  const handleLongPress = useCallback((message: Message) => {
    if (message.pending || message.failed) {
      return;
    }
    setSelectedMessage(message);
  }, []);

  const closeSheet = useCallback(() => setSelectedMessage(null), []);

  const renderItem = useCallback(
    ({ item, index }: { item: Message; index: number }) => {
      const isMine = item.sender_id === user?.id;
      // With inverted list, the "previous" visual message is the next index.
      const nextMessage = messages[index + 1];
      const showSender = conversation?.type !== 'direct' && (!nextMessage || nextMessage.sender_id !== item.sender_id);
      return <MessageBubble message={item} isMine={isMine} showSender={showSender} onLongPress={handleLongPress} onFirstPlay={handleFirstPlay} />;
    },
    [messages, user?.id, conversation?.type, handleLongPress, handleFirstPlay],
  );

  const sheetMessage = selectedMessage;

  return (
    <KeyboardAvoidingView
      className="flex-1"
      style={{ backgroundColor: '#efeae2' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View className="flex-row items-center px-2 py-2" style={{ backgroundColor: '#7C3AED', paddingTop: 48 }}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8} className="p-2 mr-1">
          <ArrowLeft size={22} color="#fff" />
        </Pressable>
        <View
          className="rounded-full items-center justify-center mr-3"
          style={{ width: 38, height: 38, backgroundColor: avatarColorFor(conversationId) }}
        >
          <Text className="text-white font-semibold">{initialsOf(title)}</Text>
        </View>
        <View className="flex-1">
          <Text className="text-white font-semibold text-[16px]" numberOfLines={1}>
            {title}
          </Text>
          <Text className="text-xs" style={{ color: 'rgba(255,255,255,0.8)' }}>
            {typingUser
              ? t('communication.chat.typing')
              : peerPresence.online
                ? t('communication.chat.online')
                : ''}
          </Text>
        </View>
      </View>

      {/* Messages — inverted list, newest at bottom */}
      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#7C3AED" />
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-center" style={{ color: '#71717a' }}>
            {t('communication.chat.loadError')}
          </Text>
        </View>
      ) : (
        <FlatList
          inverted
          data={messages}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={{ paddingHorizontal: 10, paddingVertical: 8 }}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) {
              void fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            isFetchingNextPage ? (
              <View className="py-3 items-center">
                <ActivityIndicator size="small" color="#7C3AED" />
              </View>
            ) : null
          }
          ListHeaderComponent={
            typingUser ? (
              <View className="self-start mb-1">
                <View className="rounded-2xl px-3 py-2" style={{ backgroundColor: '#ffffff', borderBottomLeftRadius: 4 }}>
                  <Text className="text-sm italic" style={{ color: '#71717a' }}>
                    {t('communication.chat.typing')}
                  </Text>
                </View>
              </View>
            ) : null
          }
        />
      )}

      {/* Reply / edit context banner */}
      {replyTo || editing ? (
        <View className="flex-row items-center px-4 py-2 border-l-4" style={{ backgroundColor: '#f4f4f5', borderLeftColor: '#7C3AED' }}>
          <View className="flex-1">
            <Text className="text-xs font-semibold" style={{ color: '#7C3AED' }}>
              {editing
                ? t('communication.chat.editMessage')
                : (replyTo?.sender_id === user?.id ? t('communication.chat.you') : replyTo?.sender?.name ?? '')}
            </Text>
            <Text className="text-sm" numberOfLines={1} style={{ color: '#71717a' }}>
              {editing ? editing.body : replyTo?.body ?? '📎'}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              setReplyTo(null);
              setEditing(null);
            }}
            hitSlop={8}
            className="p-1"
          >
            <X size={18} color="#71717a" />
          </Pressable>
        </View>
      ) : null}

      <MessageComposer
        key={editing ? `edit-${editing.id}` : 'composer'}
        initialValue={editing?.body ?? ''}
        onSend={handleSend}
        onSendFile={handleSendFile}
        onTyping={notifyTyping}
        disabled={sendMessage.isPending}
        placeholder={t('communication.chat.composerPlaceholder')}
      />

      {/* Message action sheet */}
      {sheetMessage ? (
      <Modal visible transparent animationType="fade" onRequestClose={closeSheet}>
        <Pressable className="flex-1 justify-end" style={{ backgroundColor: 'rgba(0,0,0,0.4)' }} onPress={closeSheet}>
          <Pressable onPress={(e) => e.stopPropagation()}>
            <View className="mx-3 mb-2 rounded-2xl p-4" style={{ backgroundColor: '#ffffff' }}>
              <View className="flex-row justify-around mb-2">
                {QUICK_REACTIONS.map((emoji) => (
                  <Pressable
                    key={emoji}
                    onPress={() => {
                      if (selectedMessage) {
                        reactToMessage.mutate({ messageId: sheetMessage.id, emoji });
                      }
                      closeSheet();
                    }}
                    className="p-1.5"
                  >
                    <Text className="text-2xl">{emoji}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View className="mx-3 mb-8 rounded-2xl overflow-hidden" style={{ backgroundColor: '#ffffff' }}>
              <Pressable
                className="px-4 py-3.5"
                style={({ pressed }) => ({ backgroundColor: pressed ? '#f4f4f5' : '#ffffff' })}
                onPress={() => {
                  setReplyTo(sheetMessage);
                  closeSheet();
                }}
              >
                <Text className="text-[16px]" style={{ color: '#18181b' }}>{t('communication.chat.reply')}</Text>
              </Pressable>

              {sheetMessage.sender_id === user?.id && sheetMessage.type === 'text' && !sheetMessage.is_deleted ? (
                <Pressable
                  className="px-4 py-3.5"
                  style={({ pressed }) => ({ backgroundColor: pressed ? '#f4f4f5' : '#ffffff', borderTopWidth: 0.5, borderTopColor: '#e4e4e7' })}
                  onPress={() => {
                    setEditing(sheetMessage);
                    closeSheet();
                  }}
                >
                  <Text className="text-[16px]" style={{ color: '#18181b' }}>{t('communication.chat.edit')}</Text>
                </Pressable>
              ) : null}

              {sheetMessage.sender_id === user?.id && !sheetMessage.is_deleted ? (
                <Pressable
                  className="px-4 py-3.5"
                  style={({ pressed }) => ({ backgroundColor: pressed ? '#f4f4f5' : '#ffffff', borderTopWidth: 0.5, borderTopColor: '#e4e4e7' })}
                  onPress={() => {
                    deleteMessage.mutate(sheetMessage.id);
                    closeSheet();
                  }}
                >
                  <Text className="text-[16px]" style={{ color: '#dc2626' }}>{t('communication.chat.delete')}</Text>
                </Pressable>
              ) : null}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
      ) : null}
    </KeyboardAvoidingView>
  );
}

export default ChatScreen;
