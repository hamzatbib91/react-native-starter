import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Palmtree,
  FileText,
  Users,
  Trophy,
  BookOpen,
  School,
  CalendarDays,
  type LucideIcon,
} from 'lucide-react-native';
import { eventColor } from '../../lib/calendar-events';
import type { CalendarEvent, CalendarEventType } from '../../types/calendar-event.types';

const TYPE_ICONS: Record<CalendarEventType, LucideIcon> = {
  holiday: Palmtree,
  exam: FileText,
  meeting: Users,
  activity: Trophy,
  pedagogical: BookOpen,
  academic: School,
};

interface EventCardProps {
  event: CalendarEvent;
  onPress: (event: CalendarEvent) => void;
}

export function EventCard({ event, onPress }: EventCardProps) {
  const { t, i18n } = useTranslation();
  const color = eventColor(event);
  const Icon = TYPE_ICONS[event.type] ?? CalendarDays;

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
    <TouchableOpacity
      onPress={() => onPress(event)}
      activeOpacity={0.85}
      className="bg-white rounded-2xl p-3 mb-3 flex-row items-center"
      style={{
        shadowColor: '#2E1065',
        shadowOpacity: 0.08,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
      }}
    >
      {/* Type-colored icon tile — like the reference design's illustration block */}
      <View
        className="rounded-xl items-center justify-center mr-3"
        style={{ width: 52, height: 52, backgroundColor: `${color}1a` }}
      >
        <Icon size={24} color={color} />
      </View>
      <View className="flex-1 pr-1">
        <Text className="text-[15px] font-bold text-foreground" numberOfLines={1}>
          {event.title}
        </Text>
        {event.description ? (
          <Text className="text-xs text-muted-foreground mt-0.5" numberOfLines={1}>
            {event.description}
          </Text>
        ) : null}
        <View className="flex-row items-center mt-1">
          <View
            className="rounded-full px-2 py-0.5 mr-2"
            style={{ backgroundColor: `${color}1a` }}
          >
            <Text className="text-[10px] font-bold" style={{ color }}>
              {t(`scheduling.calendar.types.${event.type}`)}
            </Text>
          </View>
          <Text className="text-xs text-muted-foreground">{dateLabel}</Text>
        </View>
        {event.is_school_closed ? (
          <Text className="text-xs font-semibold mt-1" style={{ color }}>
            {t('scheduling.calendar.schoolClosed')}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}
