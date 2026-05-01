import { createContext, useContext, useCallback, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useOwnerAuthMe,
  useOwnerAuthLogout,
  getOwnerAuthMeQueryKey,
} from "@workspace/api-client-react";
import type { Owner, TariffLimits } from "@workspace/api-client-react";

type AuthContextValue = {
  loading: boolean;
  owner: Owner | null;
  tariffLimits: TariffLimits | null;
  botCount: number;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const meQ = useOwnerAuthMe({
    query: {
      queryKey: getOwnerAuthMeQueryKey(),
      retry: false,
      refetchOnWindowFocus: true,
      staleTime: 30_000,
    },
  });
  const logoutM = useOwnerAuthLogout();

  const refresh = useCallback(async () => {
    await qc.invalidateQueries({ queryKey: getOwnerAuthMeQueryKey() });
  }, [qc]);

  const logout = useCallback(async () => {
    try {
      await logoutM.mutateAsync();
    } catch {
      // ignore
    }
    await qc.invalidateQueries({ queryKey: getOwnerAuthMeQueryKey() });
  }, [logoutM, qc]);

  const value: AuthContextValue = {
    loading: meQ.isLoading,
    owner: meQ.data?.owner ?? null,
    tariffLimits: meQ.data?.tariffLimits ?? null,
    botCount: meQ.data?.botCount ?? 0,
    refresh,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const v = useContext(AuthContext);
  if (!v) throw new Error("useAuth must be used inside <AuthProvider>");
  return v;
}
