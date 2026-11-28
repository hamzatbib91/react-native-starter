import { useMutation } from '@tanstack/react-query';
import { authRepository } from '../repositories/auth-repository';
import type { UpdatePasswordProps } from '../types/auth.types';

export function useUpdatePassword() {
  return useMutation({
    mutationFn: (data: UpdatePasswordProps) => authRepository.updatePassword(data),
  });
}
