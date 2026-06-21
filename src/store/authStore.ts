import { create } from 'zustand';
import type { User } from '@/mock/types';

interface AuthState {
  currentUser: User | null;
  login: (user: User) => void;
  logout: () => void;
}

const AUTH_KEY = 'school_management_auth';

const loadAuth = (): User | null => {
  try {
    const serialized = localStorage.getItem(AUTH_KEY);
    if (serialized === null) return null;
    return JSON.parse(serialized);
  } catch {
    return null;
  }
};

const saveAuth = (user: User | null): void => {
  if (user) {
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(AUTH_KEY);
  }
};

export const useAuthStore = create<AuthState>((set) => ({
  currentUser: loadAuth(),
  login: (user) => {
    saveAuth(user);
    set({ currentUser: user });
  },
  logout: () => {
    saveAuth(null);
    set({ currentUser: null });
  },
}));
