import { BACKEND_API_URL, AUTH_TOKEN, MODE_ENV } from '@/shared/constants';
import axios, { AxiosInstance, AxiosResponse, AxiosError, InternalAxiosRequestConfig } from 'axios';
import { secureStorage } from '@/shared/lib';
import { showToast } from '@/shared/lib/toast';
import { formatErrorApi } from '../lib';
import { AUTH_ENDPOINTS } from '@/modules/Auth/constants/api-routes.constant';
import { clearSession, refreshSession } from '@/modules/Auth/lib/session';
import { useAuthStore } from '@/modules/Auth/stores/auth.store';

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _retried?: boolean;
}

const PUBLIC_AUTH_ENDPOINTS = new Set([
  AUTH_ENDPOINTS.LOGIN,
  AUTH_ENDPOINTS.LOGOUT,
  AUTH_ENDPOINTS.REFRESH,
  AUTH_ENDPOINTS.FORGOT_PASSWORD,
  AUTH_ENDPOINTS.RESET_PASSWORD,
]);

const apiClient: AxiosInstance = axios.create({
  baseURL: BACKEND_API_URL,
  timeout: 10000,
});

const logOnDev = (message: string, log?: unknown): void => {
  if (MODE_ENV === 'development') {
    console.log(message, log);
  }
};

const hasFile = (data: Record<string, unknown>): boolean => {
  return Object.values(data).some((value) => {
    if (value instanceof Blob || (value && typeof value === 'object' && 'uri' in value)) {
      return true;
    }
    return false;
  });
};

apiClient.interceptors.request.use(async (request: InternalAxiosRequestConfig) => {
  const token = await secureStorage.get(AUTH_TOKEN);
  const config = request as RetriableRequestConfig;

  if (token && request.headers) {
    request.headers.Authorization = `Bearer ${token}`;
  }
  request.headers['X-Client'] = 'mobile';

  if (
    request.data &&
    typeof request.data === 'object' &&
    !(request.data instanceof FormData) &&
    hasFile(request.data as Record<string, unknown>)
  ) {
    const formData = new FormData();
    Object.entries(request.data as Record<string, unknown>).forEach(([key, value]) => {
      if (value instanceof Blob || (value && typeof value === 'object' && 'uri' in value)) {
        if (typeof value === 'object' && value !== null && 'uri' in value) {
          const fileValue = value as { uri: string; type?: string; name?: string };
          formData.append(key, {
            uri: fileValue.uri,
            type: fileValue.type || 'application/octet-stream',
            name: fileValue.name || 'file',
          });
        } else {
          formData.append(key, value);
        }
      } else {
        formData.append(key, String(value));
      }
    });
    request.data = formData;
    if (request.headers) {
      delete request.headers['Content-Type'];
    }
  }

  delete config._retried;
  logOnDev(`[${request.method?.toUpperCase()}] ${request.url} request`);
  return request;
});

apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError<{ errors?: Record<string, string | string[]>; message?: string }>) => {
    const request = error.config as RetriableRequestConfig | undefined;
    const method = request?.method?.toUpperCase();
    const url = request?.url;

    if (!error.response) {
      showToast.error('Network Error', 'Unable to connect to the server. Please check your internet connection.');
      logOnDev(`[${method}] ${url} network error`, error.message);
      return Promise.reject(error);
    }

    const { status, data } = error.response;

    if (
      status === 401 &&
      request &&
      !PUBLIC_AUTH_ENDPOINTS.has(url ?? '') &&
      !request._retried &&
      (await secureStorage.get(AUTH_TOKEN))
    ) {
      request._retried = true;
      try {
        const failedToken = await secureStorage.get(AUTH_TOKEN);
        const token = await refreshSession(failedToken ?? undefined);
        request.headers = request.headers ?? {};
        request.headers.Authorization = `Bearer ${token}`;
        return apiClient.request(request);
      } catch {
        await Promise.all([
          clearSession(),
          Promise.resolve().then(() => useAuthStore.getState().setStatus('unauthenticated')),
        ]);
        return Promise.reject(error.response.data);
      }
    }

    if (status === 401 && request && PUBLIC_AUTH_ENDPOINTS.has(url ?? '') && url !== AUTH_ENDPOINTS.LOGOUT) {
      await clearSession();
      useAuthStore.getState().setStatus('unauthenticated');
    }

    if (status === 422 && data?.errors) {
      const rawErrors = Object.fromEntries(
        Object.entries(data.errors).map(([key, value]) => [
          key,
          Array.isArray(value) ? value : [value],
        ]),
      );
      const denormalizedErrors = formatErrorApi(rawErrors);
      error.response.data = {
        ...data,
        errors: denormalizedErrors,
      } as typeof error.response.data;
    }

    if (status !== 422) {
      logOnDev(`[${method}] ${url} error ${status}`, data?.message);
    }

    return Promise.reject(error.response.data);
  },
);

export default apiClient;
