import { useMutation } from '@tanstack/react-query';
import { authRepository } from '../repositories/auth-repository';
import { applyAuthResponse } from '../lib/session';
import { useAuthStore } from '../stores/auth.store';
import type { LoginProps } from '../types/auth.types';

export function useLogin() {
  return useMutation({
    mutationFn: (credentials: LoginProps) => authRepository.login(credentials),
    onSuccess: async (data) => {
      await applyAuthResponse(data);
      useAuthStore.getState().setStatus('authenticated');
    },
  });
}
