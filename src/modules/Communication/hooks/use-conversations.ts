import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { conversationRepository } from '../repositories/conversation-repository';
import { QUERY_CONVERSATIONS_KEY, QUERY_CONTACTS_KEY } from '../constants/query.constant';

export function useConversations() {
  return useQuery({
    queryKey: [QUERY_CONVERSATIONS_KEY],
    queryFn: () => conversationRepository.index(),
    refetchInterval: 30000,
  });
}

export function useConversation(id: number | string) {
  return useQuery({
    queryKey: [QUERY_CONVERSATIONS_KEY, 'detail', id],
    queryFn: () => conversationRepository.show(id),
    enabled: Boolean(id),
  });
}

export function useContacts() {
  return useQuery({
    queryKey: [QUERY_CONTACTS_KEY],
    queryFn: () => conversationRepository.contacts(),
  });
}

export function useStartDirectConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: number) => conversationRepository.startDirect(userId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [QUERY_CONVERSATIONS_KEY] }),
  });
}
