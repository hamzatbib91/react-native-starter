import { useQuery } from '@tanstack/react-query';
import { authRepository } from '../repositories/auth-repository';
import { QUERY_AUTH_KEY } from '../constants/query.constant';

export function useMe(enabled = true) {
  return useQuery({
    queryKey: [QUERY_AUTH_KEY, 'me'],
    queryFn: () => authRepository.me(),
    enabled,
  });
}
