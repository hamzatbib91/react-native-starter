import { useMutation } from '@tanstack/react-query';
import { authRepository } from '../repositories/auth-repository';
import { clearSession } from '../lib/session';

export function useLogout() {
  return useMutation({
    mutationFn: () => authRepository.logout(),
    onSettled: () => clearSession(),
  });
}
