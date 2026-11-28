import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { CALENDAR_TYPE_COLORS } from '../../lib/calendar-events';
import { CALENDAR_EVENT_TYPES, type CalendarEventType } from '../../types/calendar-event.types';

interface TypeFilterChipsProps {
  selected: CalendarEventType | null;
  onSelect: (type: CalendarEventType | null) => void;
}

export function TypeFilterChips({ selected, onSelect }: TypeFilterChipsProps) {
  const { t } = useTranslation();

  const chip = (
    key: CalendarEventType | 'all',
    color: string | null,
    isActive: boolean,
    onPress: () => void,
  ) => (
    <TouchableOpacity
      key={key}
      onPress={onPress}
      className="flex-row items-center rounded-full px-3 py-1.5 mr-2 border"
      style={{
        backgroundColor: isActive ? (color ?? '#7c3aed') : 'transparent',
        borderColor: color ?? '#7c3aed',
      }}
    >
      {color ? (
        <View
          className="w-2 h-2 rounded-full mr-1.5"
          style={{ backgroundColor: isActive ? '#fff' : color }}
        />
      ) : null}
      <Text
        className="text-xs font-medium"
        style={{ color: isActive ? '#fff' : (color ?? '#7c3aed') }}
      >
        {t(`scheduling.calendar.types.${key}`)}
      </Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3">
      {chip('all', null, selected === null, () => onSelect(null))}
      {CALENDAR_EVENT_TYPES.map((type) =>
        chip(type, CALENDAR_TYPE_COLORS[type], selected === type, () =>
          onSelect(selected === type ? null : type),
        ),
      )}
    </ScrollView>
  );
}
