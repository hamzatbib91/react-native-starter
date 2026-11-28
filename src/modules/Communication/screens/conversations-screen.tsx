import React from 'react';
import { View, Text, FlatList, RefreshControl, ActivityIndicator, TextInput } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MessageCircle, Search } from 'lucide-react-native';
import { useConversations } from '../hooks/use-conversations';
import { ConversationListItem } from '../components/chat/conversation-list-item';
import { conversationTitle } from '../lib/conversation-display';
import { useAuthStore } from '@/modules/Auth/stores/auth.store';
import type { ChatStackParamList } from '../types/navigation.type';

const VIOLET = '#7C3AED';
const INK = '#2E1065';

type Navigation = NativeStackNavigationProp<ChatStackParamList, 'ConversationsList'>;

export function ConversationsScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Navigation>();
  const { data, isLoading, isError, refetch, isRefetching } = useConversations();
  const user = useAuthStore((state) => state.user);
  const [search, setSearch] = React.useState('');

  const conversations = React.useMemo(() => {
    const list = data ?? [];
    if (!search.trim()) {
      return list;
    }
    const needle = search.trim().toLowerCase();
    return list.filter((c) => conversationTitle(c, user?.id).toLowerCase().includes(needle));
  }, [data, search, user?.id]);

  return (
    <View className="flex-1" style={{ backgroundColor: VIOLET }}>
      {/* Violet header — same language as Home and Calendar */}
      <View
        style={{
          backgroundColor: VIOLET,
          paddingTop: insets.top + 16,
          paddingBottom: 58,
          paddingHorizontal: 20,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            position: 'absolute',
            width: 170,
            height: 170,
            borderRadius: 85,
            backgroundColor: 'rgba(167,139,250,0.25)',
            top: -55,
            right: -40,
          }}
        />
        <View
          style={{
            position: 'absolute',
            width: 90,
            height: 90,
            borderRadius: 45,
            backgroundColor: 'rgba(255,255,255,0.08)',
            bottom: 24,
            right: 60,
          }}
        />
        <View className="flex-row items-center">
          <View
            className="rounded-full items-center justify-center mr-3"
            style={{ width: 42, height: 42, backgroundColor: 'rgba(255,255,255,0.16)' }}
          >
            <MessageCircle size={20} color="#fff" />
          </View>
          <View>
            <Text className="text-sm" style={{ color: '#DDD6FE' }}>
              {t('communication.chat.title')}
            </Text>
            <Text className="text-white text-[22px] font-bold">
              {t('communication.chat.headerSubtitle', { count: conversations.length })}
            </Text>
          </View>
        </View>
      </View>

      {/* Content sheet */}
      <View
        className="flex-1"
        style={{
          marginTop: -36,
          borderTopLeftRadius: 32,
          borderTopRightRadius: 32,
          backgroundColor: '#f4f4f5',
        }}
      >
        {/* Floating search bar overlapping the curve */}
        <View
          className="flex-row items-center rounded-full px-4 mx-4"
          style={{
            marginTop: -22,
            height: 46,
            backgroundColor: '#ffffff',
            shadowColor: INK,
            shadowOpacity: 0.12,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 4 },
            elevation: 4,
          }}
        >
          <Search size={17} color="#a1a1aa" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t('communication.chat.searchPlaceholder')}
            placeholderTextColor="#a1a1aa"
            className="flex-1 ml-2 text-[15px]"
            style={{ color: '#18181b' }}
          />
        </View>

        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={VIOLET} />
          </View>
        ) : isError ? (
          <View className="flex-1 items-center justify-center px-8">
            <Text className="text-center" style={{ color: '#71717a' }}>
              {t('communication.chat.loadError')}
            </Text>
          </View>
        ) : (
          <FlatList
            data={conversations}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 14, paddingBottom: 24 }}
            renderItem={({ item }) => (
              <ConversationListItem
                conversation={item}
                currentUserId={user?.id}
                onPress={() =>
                  navigation.navigate('ChatThread', {
                    conversationId: item.id,
                    title: conversationTitle(item, user?.id),
                  })
                }
              />
            )}
            refreshControl={
              <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={VIOLET} colors={[VIOLET]} />
            }
            ListEmptyComponent={
              <View className="items-center justify-center py-16 px-8">
                <View
                  className="rounded-full items-center justify-center mb-4"
                  style={{ width: 72, height: 72, backgroundColor: 'rgba(124,58,237,0.1)' }}
                >
                  <MessageCircle size={32} color={VIOLET} />
                </View>
                <Text className="text-base font-bold mb-1" style={{ color: INK }}>
                  {t('communication.chat.emptyTitle')}
                </Text>
                <Text className="text-sm text-center" style={{ color: '#71717a' }}>
                  {t('communication.chat.emptyBody')}
                </Text>
              </View>
            }
          />
        )}
      </View>
    </View>
  );
}

export default ConversationsScreen;
