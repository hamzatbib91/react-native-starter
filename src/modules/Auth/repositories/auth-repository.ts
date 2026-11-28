import apiClient from '@/shared/config/api-client';
import { REFRESH_TOKEN } from '@/shared/constants';
import { secureStorage } from '@/shared/lib';
import { AUTH_ENDPOINTS } from '../constants/api-routes.constant';
import type { Auth, AuthMessage, AuthResponse, LoginProps, ResetPasswordProps, UpdatePasswordProps } from '../types/auth.types';

export class AuthRepository {
  async login(data: LoginProps): Promise<AuthResponse> {
    const response = await apiClient.post<{ data: AuthResponse }>(AUTH_ENDPOINTS.LOGIN, data);
    return response.data.data;
  }

  async logout(): Promise<void> {
    const refreshToken = await secureStorage.get(REFRESH_TOKEN);
    try {
      await apiClient.post(AUTH_ENDPOINTS.LOGOUT, refreshToken ? { refresh_token: refreshToken } : {});
    } catch {
      // Local session cleanup must always continue.
    }
  }

  async me(): Promise<Auth> {
    const response = await apiClient.get<{ data: Auth }>(AUTH_ENDPOINTS.USER);
    return response.data.data;
  }

  async forgotPassword(email: string): Promise<AuthMessage> {
    const response = await apiClient.post<{ data: AuthMessage }>(AUTH_ENDPOINTS.FORGOT_PASSWORD, { email });
    return response.data.data;
  }

  async resetPassword(data: ResetPasswordProps): Promise<AuthMessage> {
    const response = await apiClient.post<{ data: AuthMessage }>(AUTH_ENDPOINTS.RESET_PASSWORD, data);
    return response.data.data;
  }

  async updatePassword(data: UpdatePasswordProps): Promise<AuthMessage> {
    const response = await apiClient.put<{ data: AuthMessage }>(AUTH_ENDPOINTS.UPDATE_PASSWORD, data);
    return response.data.data;
  }

  async resendEmail(): Promise<AuthMessage> {
    const response = await apiClient.post<{ data: AuthMessage }>(AUTH_ENDPOINTS.RESEND_EMAIL);
    return response.data.data;
  }
}

export const authRepository = new AuthRepository();
