import React from 'react';
import { Modal, View, Text, TouchableOpacity, ScrollView, TouchableWithoutFeedback } from 'react-native';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react-native';
import { eventColor } from '../../lib/calendar-events';
import type { CalendarEvent } from '../../types/calendar-event.types';

interface EventDetailSheetProps {
  event: CalendarEvent | null;
  onClose: () => void;
}

export function EventDetailSheet({ event, onClose }: EventDetailSheetProps) {
  const { t } = useTranslation();

  if (!event) {
    return null;
  }

  const color = eventColor(event);

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View className="flex-1 bg-black/40 justify-end">
          <TouchableWithoutFeedback>
            <View className="bg-card rounded-t-3xl p-6 pb-10">
              <View className="flex-row items-center justify-between mb-4">
                <View
                  className="flex-row items-center rounded-full px-3 py-1"
                  style={{ backgroundColor: `${color}1a` }}
                >
                  <View className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: color }} />
                  <Text className="text-xs font-semibold" style={{ color }}>
                    {t(`scheduling.calendar.types.${event.type}`)}
                  </Text>
                </View>
                <TouchableOpacity onPress={onClose} hitSlop={12}>
                  <X size={20} color="#71717a" />
                </TouchableOpacity>
              </View>

              <Text className="text-xl font-bold text-foreground mb-2">{event.title}</Text>

              {event.is_school_closed ? (
                <View className="rounded-xl px-3 py-2 mb-3" style={{ backgroundColor: '#16a34a1a' }}>
                  <Text className="text-sm font-semibold" style={{ color: '#16a34a' }}>
                    {t('scheduling.calendar.schoolClosed')}
                  </Text>
                </View>
              ) : null}

              <View className="mb-3">
                <Text className="text-xs text-muted-foreground mb-1">
                  {event.start_date === event.end_date
                    ? event.start_date
                    : `${event.start_date} → ${event.end_date}`}
                  {event.is_all_day ? ` · ${t('scheduling.calendar.allDay')}` : ''}
                </Text>
                {event.audience ? (
                  <Text className="text-xs text-muted-foreground">
                    {t(`scheduling.calendar.audiences.${event.audience}`)}
                  </Text>
                ) : null}
              </View>

              {event.description ? (
                <ScrollView className="max-h-48">
                  <Text className="text-sm text-foreground leading-5">{event.description}</Text>
                </ScrollView>
              ) : null}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}
