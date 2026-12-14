import React, { createContext, useContext } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { AuthUser, UserRole } from '../../packages/shared/types';

interface SandboxSignupPayload {
  fullName: string;
  organizationName: string;
  email: string;
  password: string;
  accountType: 'verified_business' | 'pending_business' | 'verified_optometrist';
  state: 'Telangana' | 'Andhra Pradesh';
  district: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  role: UserRole;
  authenticated: boolean;
  isLoading: boolean;
  loginWithDemoKey: (demoKey: string) => Promise<AuthUser>;
  loginWithCredentials: (email: string, password?: string) => Promise<AuthUser>;
  createSandboxLogin: (payload: SandboxSignupPayload) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: api.getAuthMe,
    staleTime: 30_000,
  });

  const refreshAuth = async () => {
    await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
    await queryClient.invalidateQueries({ queryKey: ['products'] });
    await queryClient.invalidateQueries({ queryKey: ['product'] });
    await queryClient.invalidateQueries({ queryKey: ['portal'] });
  };

  const loginWithDemoKey = async (demoKey: string) => {
    const res = await api.login({ demoKey });
    await refreshAuth();
    return res.user;
  };

  const loginWithCredentials = async (email: string, password?: string) => {
    const res = await api.login({ email, password });
    await refreshAuth();
    return res.user;
  };

  const createSandboxLogin = async (payload: SandboxSignupPayload) => {
    const res = await api.createSandboxLogin(payload);
    await refreshAuth();
    return res.user;
  };

  const logout = async () => {
    queryClient.removeQueries({ queryKey: ['portal'] });
    await api.logout();
    await refreshAuth();
  };

  return (
    <AuthContext.Provider
      value={{
        user: data?.user ?? null,
        role: data?.role ?? UserRole.PUBLIC_VISITOR,
        authenticated: data?.authenticated ?? false,
        isLoading,
        loginWithDemoKey,
        loginWithCredentials,
        createSandboxLogin,
        logout,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
