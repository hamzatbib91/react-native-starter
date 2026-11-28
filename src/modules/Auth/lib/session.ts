import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BACKEND_API_URL, AUTH_TOKEN, REFRESH_TOKEN, TOKEN_TYPE, USER_DATA } from '@/shared/constants';
import { secureStorage } from '@/shared/lib';
import { AUTH_ENDPOINTS } from '../constants/api-routes.constant';
import { useAuthStore } from '../stores/auth.store';
import type { AuthResponse } from '../types/auth.types';

export async function applyAuthResponse(data: AuthResponse): Promise<void> {
  await secureStorage.set(AUTH_TOKEN, data.access_token);
  await secureStorage.set(TOKEN_TYPE, data.token_type);
  if (data.refresh_token) {
    await secureStorage.set(REFRESH_TOKEN, data.refresh_token);
  }
  await AsyncStorage.setItem(USER_DATA, JSON.stringify(data.user));
  useAuthStore.getState().setUser(data.user);
  useAuthStore.getState().setImpersonating(data.is_impersonating ?? false);
}

export async function clearSession(): Promise<void> {
  await Promise.all([
    secureStorage.remove(AUTH_TOKEN),
    secureStorage.remove(REFRESH_TOKEN),
    secureStorage.remove(TOKEN_TYPE),
    AsyncStorage.removeItem(USER_DATA),
  ]);
  useAuthStore.getState().reset();
}

let inflight: Promise<string> | null = null;

export function refreshSession(failedToken?: string): Promise<string> {
  inflight ??= (async () => {
    const latest = await secureStorage.get(AUTH_TOKEN);
    if (latest && failedToken && latest !== failedToken) {
      return latest;
    }

    const refreshToken = await secureStorage.get(REFRESH_TOKEN);
    if (!refreshToken) {
      throw new Error('No refresh token');
    }

    const response = await axios.post<{ data: AuthResponse }>(
      `${BACKEND_API_URL}${AUTH_ENDPOINTS.REFRESH}`,
      { refresh_token: refreshToken },
      { headers: { 'X-Client': 'mobile' } },
    );
    const data = response.data.data;
    if (!data?.access_token) {
      throw new Error('Empty refresh response');
    }

    await applyAuthResponse(data);
    return data.access_token;
  })().finally(() => {
    inflight = null;
  });

  return inflight;
}
