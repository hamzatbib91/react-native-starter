import { useMutation } from '@tanstack/react-query';
import { authRepository } from '../repositories/auth-repository';
import type { ResetPasswordProps } from '../types/auth.types';

export function useResetPassword() {
  return useMutation({
    mutationFn: (data: ResetPasswordProps) => authRepository.resetPassword(data),
  });
}
