import React, { useMemo } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LogOut, ChevronRight, CalendarDays } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/modules/Auth/stores/auth.store';
import { useLogout } from '@/modules/Auth/hooks/use-logout';
import { LogoMark } from '@/shared/components/ui/logo-mark';
import { useCalendarFeed } from '@/modules/Scheduling/hooks/use-calendar-feed';
import { eventColor, monthRange, toDateKey } from '@/modules/Scheduling/lib/calendar-events';
import type { CalendarEvent } from '@/modules/Scheduling/types/calendar-event.types';

const VIOLET = '#7C3AED';
const INK = '#2E1065';

interface FeatureCardProps {
  title: string;
  subtitle: string;
  image: number;
  tint: string;
  imageWidth?: number;
  imageHeight?: number;
  onPress: () => void;
}

function FeatureCard({
  title,
  subtitle,
  image,
  tint,
  imageWidth = 96,
  imageHeight = 82,
  onPress,
}: FeatureCardProps) {
  const { t } = useTranslation();

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center rounded-3xl p-4 mb-4"
      style={({ pressed }) => ({
        backgroundColor: '#ffffff',
        opacity: pressed ? 0.94 : 1,
        borderWidth: 1,
        borderColor: '#EDE9FE',
        shadowColor: INK,
        shadowOpacity: 0.18,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 6 },
        elevation: 5,
      })}
    >
      <View className="flex-1 pr-3">
        <Text className="text-[17px] font-bold" style={{ color: INK }}>
          {title}
        </Text>
        <Text className="text-[13px] mt-1 mb-2.5 leading-4" style={{ color: '#52525b' }}>
          {subtitle}
        </Text>
        <View
          className="flex-row items-center self-start rounded-full px-3 py-1"
          style={{ backgroundColor: 'rgba(124,58,237,0.12)' }}
        >
          <Text className="text-xs font-bold" style={{ color: VIOLET }}>
            {t('home.open')}
          </Text>
          <ChevronRight size={14} color={VIOLET} />
        </View>
      </View>
      <View
        className="rounded-2xl items-center justify-center"
        style={{ backgroundColor: tint, width: imageWidth + 16, height: imageHeight + 16 }}
      >
        <Image
          source={image}
          style={{ width: imageWidth, height: imageHeight }}
          resizeMode="contain"
        />
      </View>
    </Pressable>
  );
}

function EventRow({ event, onPress }: { event: CalendarEvent; onPress: () => void }) {
  const { t, i18n } = useTranslation();
  const color = eventColor(event);

  const formatDay = (key: string) =>
    new Date(`${key}T12:00:00`).toLocaleDateString(i18n.language, {
      day: 'numeric',
      month: 'short',
    });
  const dateLabel =
    event.start_date === event.end_date
      ? formatDay(event.start_date)
      : `${formatDay(event.start_date)} → ${formatDay(event.end_date)}`;

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center rounded-2xl bg-white p-3 mb-2.5"
      style={({ pressed }) => ({
        opacity: pressed ? 0.9 : 1,
        shadowColor: '#000',
        shadowOpacity: 0.05,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
      })}
    >
      <View
        className="rounded-full mr-3"
        style={{ width: 4, alignSelf: 'stretch', backgroundColor: color }}
      />
      <View className="flex-1 pr-2">
        <Text className="text-[14px] font-semibold text-foreground" numberOfLines={1}>
          {event.title}
        </Text>
        <Text className="text-xs mt-0.5" style={{ color }}>
          {t(`scheduling.calendar.types.${event.type}`)} · {dateLabel}
        </Text>
      </View>
      <ChevronRight size={16} color="#a1a1aa" />
    </Pressable>
  );
}

export function HomeScreen() {
  const { user } = useAuthStore();
  const logoutMutation = useLogout();
  const navigation = useNavigation();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const firstName = user?.name?.split(' ')[0] ?? '';
  const navigate = (name: string) =>
    (navigation as { navigate: (n: string) => void }).navigate(name);

  const range = useMemo(() => monthRange(toDateKey(new Date())), []);
  const { data: events, isLoading } = useCalendarFeed({
    start_date: range.start,
    end_date: range.end,
  });

  const upcoming = useMemo(() => {
    const today = toDateKey(new Date());
    return (events ?? [])
      .filter((e) => e.end_date >= today)
      .sort((a, b) => a.start_date.localeCompare(b.start_date))
      .slice(0, 4);
  }, [events]);

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: '#f4f4f5' }}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 32 }}
    >
      {/* Violet header */}
      <View
        style={{
          backgroundColor: VIOLET,
          paddingTop: insets.top + 16,
          paddingBottom: 70,
          paddingHorizontal: 20,
          borderBottomLeftRadius: 32,
          borderBottomRightRadius: 32,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            position: 'absolute',
            width: 180,
            height: 180,
            borderRadius: 90,
            backgroundColor: 'rgba(167,139,250,0.25)',
            top: -60,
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
            bottom: 20,
            right: 70,
          }}
        />
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center">
            <LogoMark size={26} color="#ffffff" />
            <Text className="text-white text-lg font-bold ml-2">e-scooly</Text>
          </View>
          <Pressable
            onPress={() => logoutMutation.mutate()}
            hitSlop={8}
            className="rounded-full items-center justify-center"
            style={{ width: 38, height: 38, backgroundColor: 'rgba(255,255,255,0.18)' }}
          >
            <LogOut size={18} color="#fff" />
          </Pressable>
        </View>

        <Text className="text-sm mt-6" style={{ color: '#DDD6FE' }}>
          {t('home.greeting')}
        </Text>
        <Text className="text-white text-[26px] font-bold">{firstName}</Text>
      </View>

      {/* Content sheet curving up over the violet header */}
      <View
        style={{
          marginTop: -40,
          borderTopLeftRadius: 32,
          borderTopRightRadius: 32,
          backgroundColor: '#f4f4f5',
          paddingTop: 20,
        }}
      >
      {/* Feature cards */}
      <View className="px-5">
        <FeatureCard
          title={t('home.chatCard.title')}
          subtitle={t('home.chatCard.subtitle')}
          image={require('@/assets/images/multiuser-img2.webp')}
          tint="#EDE9FE"
          imageWidth={92}
          imageHeight={76}
          onPress={() => navigate('Chat')}
        />
        <FeatureCard
          title={t('home.calendarCard.title')}
          subtitle={t('home.calendarCard.subtitle')}
          image={require('@/assets/images/report7.webp')}
          tint="#F5F3FF"
          imageWidth={72}
          imageHeight={80}
          onPress={() => navigate('Calendar')}
        />
      </View>

      {/* Upcoming events */}
      <View className="px-5 mt-2">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center">
            <CalendarDays size={17} color={VIOLET} />
            <Text className="text-base font-bold ml-2" style={{ color: INK }}>
              {t('home.upcoming')}
            </Text>
          </View>
          <Pressable onPress={() => navigate('Calendar')} hitSlop={8}>
            <Text className="text-xs font-bold" style={{ color: VIOLET }}>
              {t('home.viewAll')}
            </Text>
          </Pressable>
        </View>

        {isLoading ? (
          <View className="items-center py-6">
            <ActivityIndicator color={VIOLET} />
          </View>
        ) : upcoming.length === 0 ? (
          <View
            className="rounded-2xl bg-white items-center py-6"
            style={{
              shadowColor: '#000',
              shadowOpacity: 0.05,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 2 },
              elevation: 2,
            }}
          >
            <Text className="text-sm text-muted-foreground">{t('home.noUpcoming')}</Text>
          </View>
        ) : (
          upcoming.map((event) => (
            <EventRow key={event.id} event={event} onPress={() => navigate('Calendar')} />
          ))
        )}
      </View>
      </View>
    </ScrollView>
  );
}

export default HomeScreen;
