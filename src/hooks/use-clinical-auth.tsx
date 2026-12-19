import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { syncAccount } from "@/lib/dentbridge.functions";

type Account = Awaited<ReturnType<typeof syncAccount>>;
type SignedIn = { id: string; email: string; name: string };
type AuthState = { user: SignedIn | null; loading: boolean; account: Account | null; accountLoading: boolean; accountError: string | null; refreshAccount: () => Promise<unknown> };
const AuthContext = createContext<AuthState>({ user: null, loading: true, account: null, accountLoading: false, accountError: null, refreshAccount: async () => {} });

function nameOf(session: Session): string {
  const meta = session.user.user_metadata;
  const value: unknown = meta["full_name"] ?? meta["name"];
  return typeof value === "string" ? value : "";
}

export function ClinicalAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const qc = useQueryClient();
  useEffect(() => {
    // The listener is registered first so no sign-in or sign-out is missed while the stored session loads.
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      setReady(true);
      // Nothing private may stay on screen for the next person on this device.
      if (event === "SIGNED_OUT") qc.clear();
    });
    void supabase.auth.getSession().then(({ data: current }) => {
      setSession(current.session);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, [qc]);
  const sync = useServerFn(syncAccount);
  const user = session ? { id: session.user.id, email: session.user.email ?? "", name: nameOf(session) } : null;
  // The account is private: it is only requested once a session exists.
  const account = useQuery({ queryKey: ["account", user?.id], queryFn: () => sync(), enabled: Boolean(user), staleTime: 60_000, retry: 1 });
  return (
    <AuthContext.Provider
      value={{
        user,
        loading: !ready,
        account: user ? (account.data ?? null) : null,
        accountLoading: Boolean(user) && account.isPending,
        accountError: account.error ? account.error.message : null,
        refreshAccount: () => qc.invalidateQueries({ queryKey: ["account"] }),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useClinicalAuth() {
  return useContext(AuthContext);
}
