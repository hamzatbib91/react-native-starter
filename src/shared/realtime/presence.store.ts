import { create } from 'zustand';

export interface PresenceMember {
  id: number;
  name?: string;
  avatar?: string | null;
  last_seen_at?: string | null;
}

interface PresenceStore {
  /** user id → member info for everyone currently online. */
  members: Record<number, PresenceMember>;
  setHere: (members: PresenceMember[]) => void;
  setJoining: (member: PresenceMember) => void;
  setLeaving: (member: PresenceMember) => void;
  reset: () => void;
}

export const usePresenceStore = create<PresenceStore>()((set) => ({
  members: {},
  setHere: (members) =>
    set({
      members: Object.fromEntries(
        members.filter((m) => m && m.id != null).map((m) => [m.id, m]),
      ),
    }),
  setJoining: (member) =>
    set((state) =>
      member && member.id != null
        ? { members: { ...state.members, [member.id]: member } }
        : state,
    ),
  setLeaving: (member) =>
    set((state) => {
      if (!member || member.id == null) return state;
      const next = { ...state.members };
      delete next[member.id];
      return { members: next };
    }),
  reset: () => set({ members: {} }),
}));

/** Live presence for one user, with REST fields as fallback — mirrors the web. */
export const presenceOf = (
  members: Record<number, PresenceMember>,
  userId: number | undefined,
  fallback?: { is_online?: boolean; last_seen_at?: string | null },
): { online: boolean; lastSeenAt: string | null } => {
  const member = userId != null ? members[userId] : undefined;
  return {
    online: member != null || (fallback?.is_online ?? false),
    lastSeenAt: member?.last_seen_at ?? fallback?.last_seen_at ?? null,
  };
};
