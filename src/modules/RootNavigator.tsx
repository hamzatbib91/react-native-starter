import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'react-native';
import { CalendarDays, Home, MessageCircle } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import AuthStack from '@/modules/Auth/navigation';
import { authRepository } from '@/modules/Auth/repositories/auth-repository';
import { clearSession } from '@/modules/Auth/lib/session';
import { secureStorage } from '@/shared/lib';
import { AUTH_TOKEN, REFRESH_TOKEN } from '@/shared/constants';
import { useAuthStore } from '@/modules/Auth/stores/auth.store';
import HomeScreen from '@/modules/Home/screens/home-screen';
import CalendarScreen from '@/modules/Scheduling/screens/calendar-screen';
import ChatStack from '@/modules/Communication/navigation/chat-stack';
import RealtimeProvider from '@/shared/realtime/realtime-provider';

const Tab = createBottomTabNavigator();

function AppTabs() {
  const { t } = useTranslation();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#7C3AED',
        tabBarInactiveTintColor: '#71717a',
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: t('home.tab'),
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Chat"
        component={ChatStack}
        options={{
          title: t('communication.chat.title'),
          tabBarIcon: ({ color, size }) => <MessageCircle color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Calendar"
        component={CalendarScreen}
        options={{
          title: t('scheduling.calendar.title'),
          tabBarIcon: ({ color, size }) => <CalendarDays color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const status = useAuthStore((state) => state.status);
  const setUser = useAuthStore((state) => state.setUser);
  const setStatus = useAuthStore((state) => state.setStatus);

  useEffect(() => {
    let mounted = true;

    const bootstrap = async () => {
      // No stored credentials at all → straight to login, no network calls.
      const [accessToken, refreshToken] = await Promise.all([
        secureStorage.get(AUTH_TOKEN),
        secureStorage.get(REFRESH_TOKEN),
      ]);
      if (!accessToken && !refreshToken) {
        if (mounted) setStatus('unauthenticated');
        return;
      }

      // Try the access token first — it may still be valid even when the
      // refresh token is expired. On a 401 the api-client interceptor
      // refreshes and retries transparently, so this single call covers both.
      try {
        const user = await authRepository.me();
        if (!mounted) return;
        setUser(user);
        setStatus('authenticated');
      } catch {
        if (!mounted) return;
        await clearSession();
        setStatus('unauthenticated');
      }
    };

    void bootstrap();
    return () => {
      mounted = false;
    };
  }, [setStatus, setUser]);

  return (
    <NavigationContainer>
      {status === 'unknown' ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#7C3AED" />
        </View>
      ) : status === 'authenticated' ? (
        <RealtimeProvider>
          <AppTabs />
        </RealtimeProvider>
      ) : (
        <AuthStack />
      )}
      <StatusBar barStyle="dark-content" />
    </NavigationContainer>
  );
}

export default RootNavigator;
