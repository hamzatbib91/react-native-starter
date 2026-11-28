import React, { useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Calendar, type DateData } from 'react-native-calendars';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { CalendarDays } from 'lucide-react-native';
import { applyCalendarLocale } from '../lib/calendar-locales';
import { useCalendarFeed } from '../hooks/use-calendar-feed';
import { eventsByDay, eventColor, monthRange, toDateKey } from '../lib/calendar-events';
import type { CalendarEvent, CalendarEventType } from '../types/calendar-event.types';
import { TypeFilterChips } from '../components/calendar/type-filter-chips';
import { EventCard } from '../components/calendar/event-card';
import { EventDetailSheet } from '../components/calendar/event-detail-sheet';

const VIOLET = '#7C3AED';
const INK = '#2E1065';

export function CalendarScreen() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const [visibleMonth, setVisibleMonth] = useState(() => toDateKey(new Date()));
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<CalendarEventType | null>(null);
  const [detailEvent, setDetailEvent] = useState<CalendarEvent | null>(null);

  applyCalendarLocale(i18n.language);

  // Light theme — calendar lives on a white card inside the content sheet.
  const calendarTheme = {
    calendarBackground: '#ffffff',
    monthTextColor: INK,
    textMonthFontWeight: '700' as const,
    textMonthFontSize: 16,
    dayTextColor: '#3f3f46',
    textDayFontSize: 14,
    textSectionTitleColor: '#a1a1aa',
    textDayHeaderFontSize: 11,
    selectedDayBackgroundColor: VIOLET,
    selectedDayTextColor: '#ffffff',
    todayTextColor: VIOLET,
    textDisabledColor: '#e4e4e7',
    arrowColor: VIOLET,
    dotColor: VIOLET,
    selectedDotColor: '#ffffff',
    'stylesheet.calendar.header': {
      header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: 'transparent',
        paddingHorizontal: 10,
        marginTop: 2,
        marginBottom: 4,
      },
      week: {
        marginTop: 2,
        marginBottom: 6,
        flexDirection: 'row',
        justifyContent: 'space-around',
      },
    },
  };

  const range = useMemo(() => monthRange(visibleMonth), [visibleMonth]);
  const { data: events, isLoading, isError, refetch, isRefetching } = useCalendarFeed({
    start_date: range.start,
    end_date: range.end,
    type: typeFilter ?? undefined,
  });

  const byDay = useMemo(
    () => eventsByDay(events ?? [], range.start, range.end),
    [events, range],
  );

  const markedDates = useMemo(() => {
    const marks: Record<string, object> = {};
    // Circle color = the day's first event type color; selected days turn pink.
    const circle = (color: string, selected: boolean) => ({
      container: {
        backgroundColor: selected ? '#EC4899' : color,
        borderRadius: 16,
        width: 32,
        height: 32,
        justifyContent: 'center',
        alignItems: 'center',
        alignSelf: 'center',
        ...(selected
          ? {
              shadowColor: '#EC4899',
              shadowOpacity: 0.45,
              shadowRadius: 6,
              shadowOffset: { width: 0, height: 2 },
              elevation: 3,
            }
          : {}),
      },
      text: { color: '#ffffff', fontWeight: '700' },
    });
    for (const [day, dayEvents] of Object.entries(byDay)) {
      marks[day] = {
        customStyles: circle(eventColor(dayEvents[0]), day === selectedDay),
      };
    }
    if (selectedDay && !marks[selectedDay]) {
      marks[selectedDay] = {
        customStyles: {
          container: {
            backgroundColor: '#EC4899',
            borderRadius: 16,
            width: 32,
            height: 32,
            justifyContent: 'center',
            alignItems: 'center',
            alignSelf: 'center',
            shadowColor: '#EC4899',
            shadowOpacity: 0.45,
            shadowRadius: 6,
            shadowOffset: { width: 0, height: 2 },
            elevation: 3,
          },
          text: { color: '#ffffff', fontWeight: '700' },
        },
      };
    }
    return marks;
  }, [byDay, selectedDay]);

  const listEvents = useMemo(() => {
    if (selectedDay) {
      return byDay[selectedDay] ?? [];
    }
    return (events ?? [])
      .slice()
      .sort((a, b) => a.start_date.localeCompare(b.start_date));
  }, [events, byDay, selectedDay]);

  const todayKey = toDateKey(new Date());

  return (
    <View className="flex-1" style={{ backgroundColor: VIOLET }}>
      <ScrollView
        style={{ backgroundColor: '#f4f4f5' }}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#7c3aed" />
        }
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Violet header — same language as the Home screen */}
        <View
          style={{
            backgroundColor: VIOLET,
            paddingTop: insets.top + 16,
            paddingBottom: 64,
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
              <CalendarDays size={20} color="#fff" />
            </View>
            <View>
              <Text className="text-sm" style={{ color: '#DDD6FE' }}>
                {t('scheduling.calendar.title')}
              </Text>
              <Text className="text-white text-[22px] font-bold" style={{ textTransform: 'capitalize' }}>
                {new Date(`${todayKey}T12:00:00`).toLocaleDateString(i18n.language, {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </Text>
            </View>
          </View>
        </View>

        {/* Content sheet curving up over the header */}
        <View
          style={{
            marginTop: -40,
            borderTopLeftRadius: 32,
            borderTopRightRadius: 32,
            backgroundColor: '#f4f4f5',
            paddingTop: 20,
            paddingHorizontal: 16,
          }}
        >
          {/* White calendar card */}
          <View
            className="rounded-3xl mb-5 overflow-hidden"
            style={{
              backgroundColor: '#ffffff',
              shadowColor: INK,
              shadowOpacity: 0.12,
              shadowRadius: 14,
              shadowOffset: { width: 0, height: 6 },
              elevation: 4,
            }}
          >
            {isLoading ? (
              <View className="items-center justify-center" style={{ height: 320 }}>
                <ActivityIndicator color={VIOLET} size="large" />
              </View>
            ) : (
              <Calendar
                key={`${visibleMonth}-${i18n.language}`}
                current={visibleMonth}
                markingType="custom"
                markedDates={markedDates}
                onDayPress={(day: DateData) =>
                  setSelectedDay((prev) => (prev === day.dateString ? null : day.dateString))
                }
                onMonthChange={(month: DateData) => {
                  setVisibleMonth(month.dateString);
                  setSelectedDay(null);
                }}
                theme={calendarTheme}
                firstDay={1}
              />
            )}
          </View>

          {/* Type filter chips */}
          <TypeFilterChips selected={typeFilter} onSelect={setTypeFilter} />

          {/* Section title */}
          <Text
            className="text-lg font-bold mb-3"
            style={{ color: INK, textTransform: 'capitalize' }}
          >
            {selectedDay
              ? new Date(`${selectedDay}T12:00:00`).toLocaleDateString(i18n.language, {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })
              : t('scheduling.calendar.upcomingEvents')}
          </Text>

          {/* Error state */}
          {isError ? (
            <View className="items-center py-8">
              <Text className="text-sm text-muted-foreground mb-3">
                {t('scheduling.calendar.loadError')}
              </Text>
              <TouchableOpacity
                onPress={() => refetch()}
                className="rounded-full px-5 py-2"
                style={{ backgroundColor: VIOLET }}
              >
                <Text className="text-white text-sm font-semibold">
                  {t('scheduling.calendar.retry')}
                </Text>
              </TouchableOpacity>
            </View>
          ) : listEvents.length === 0 && !isLoading ? (
            <View className="items-center py-8">
              <Text className="text-sm text-muted-foreground">
                {selectedDay
                  ? t('scheduling.calendar.noEventsForDay')
                  : t('scheduling.calendar.noEvents')}
              </Text>
            </View>
          ) : (
            listEvents.map((event) => (
              <EventCard key={event.id} event={event} onPress={setDetailEvent} />
            ))
          )}
        </View>
      </ScrollView>

      <EventDetailSheet event={detailEvent} onClose={() => setDetailEvent(null)} />
    </View>
  );
}

export default CalendarScreen;
