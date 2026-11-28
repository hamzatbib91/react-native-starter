import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Auth } from '../types/auth.types';
import PERMISSIONS from '@/shared/constants/permissions';
import { MODE_ENV } from '@/shared/constants';

type AuthStatus = 'unknown' | 'authenticated' | 'unauthenticated';

type AuthStore = {
  user: Auth | null;
  permissions: string[];
  status: AuthStatus;
  isImpersonating: boolean;
  setUser: (user: Auth) => void;
  setStatus: (status: AuthStatus) => void;
  setImpersonating: (value: boolean) => void;
  reset: () => void;
};

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      permissions: [],
      status: 'unknown',
      isImpersonating: false,
      setUser: (user) => {
        const roleName = user.role?.name as keyof typeof PERMISSIONS | undefined;
        const permissions: string[] = roleName && roleName in PERMISSIONS ? [...PERMISSIONS[roleName]] : [];
        if (permissions.length === 0 && MODE_ENV === 'development') {
          console.warn(`[auth] no permissions mapped for role "${user.role?.name}" — everything permission-gated will be hidden`);
        }
        set({ user, permissions });
      },
      setStatus: (status) => set({ status }),
      setImpersonating: (value) => set({ isImpersonating: value }),
      reset: () => set({ user: null, permissions: [], status: 'unauthenticated', isImpersonating: false }),
    }),
    {
      name: 'auth-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ user: state.user, permissions: state.permissions }),
      onRehydrateStorage: () => (state) => {
        state?.setStatus('unknown');
      },
    },
  ),
);
