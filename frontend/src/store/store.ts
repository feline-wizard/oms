import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import type { User, AuthState } from '@/types';

interface AppState {
  // Auth state
  auth: AuthState;

  // Auth actions
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  login: (user: User, token: string) => void;
  logout: () => void;

  // UI state
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
}

const initialAuthState: AuthState = {
  user: null,
  token: null,
  isAuthenticated: false,
};

export const useAppStore = create<AppState>()(
  devtools(
    persist(
      (set) => ({
        // Initial auth state
        auth: initialAuthState,

        // Auth actions
        setUser: (user) =>
          set(
            (state) => ({
              auth: {
                ...state.auth,
                user,
                isAuthenticated: !!user,
              },
            }),
            false,
            'setUser'
          ),

        setToken: (token) =>
          set(
            (state) => ({
              auth: {
                ...state.auth,
                token,
              },
            }),
            false,
            'setToken'
          ),

        login: (user, token) => {
          localStorage.setItem('auth_token', token);
          set(
            {
              auth: {
                user,
                token,
                isAuthenticated: true,
              },
            },
            false,
            'login'
          );
        },

        logout: () => {
          localStorage.removeItem('auth_token');
          set(
            {
              auth: initialAuthState,
            },
            false,
            'logout'
          );
        },

        // UI state
        sidebarOpen: true,
        toggleSidebar: () =>
          set(
            (state) => ({ sidebarOpen: !state.sidebarOpen }),
            false,
            'toggleSidebar'
          ),
        setSidebarOpen: (open) =>
          set({ sidebarOpen: open }, false, 'setSidebarOpen'),
      }),
      {
        name: 'oms-store',
        partialize: (state) => ({
          auth: state.auth,
          sidebarOpen: state.sidebarOpen,
        }),
      }
    ),
    { name: 'OMS Store' }
  )
);
