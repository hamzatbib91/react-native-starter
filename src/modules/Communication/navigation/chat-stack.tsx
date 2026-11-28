import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ConversationsScreen from '../screens/conversations-screen';
import ChatScreen from '../screens/chat-screen';
import type { ChatStackParamList } from '../types/navigation.type';

const Stack = createNativeStackNavigator<ChatStackParamList>();

export function ChatStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ConversationsList" component={ConversationsScreen} />
      <Stack.Screen name="ChatThread" component={ChatScreen} />
    </Stack.Navigator>
  );
}

export default ChatStack;
