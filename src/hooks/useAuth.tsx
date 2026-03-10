import { useEffect, useState, createContext, useContext, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  loading: true,
  isAdmin: false,
  signOut: async () => {},
});

async function resolveAdminStatus(userId: string): Promise<boolean> {
  const { data: roleRow, error: roleError } = await supabase
    .from("user_roles")
    .select("id")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();

  if (!roleError && !!roleRow) return true;

  const { data: hasRole } = await supabase.rpc("has_role", {
    _user_id: userId,
    _role: "admin",
  });

  return !!hasRole;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;

    // Safety timeout: if auth never resolves in 5s, stop loading to prevent white screen
    const timeout = setTimeout(() => {
      if (active && loading) {
        console.warn("[Auth] Safety timeout — forcing loading=false");
        setLoading(false);
      }
    }, 5000);

    const syncAuthState = async (nextSession: Session | null) => {
      if (!active) return;

      setSession(nextSession);

      if (nextSession?.user) {
        try {
          const admin = await resolveAdminStatus(nextSession.user.id);
          if (active) setIsAdmin(admin);
        } catch (err) {
          console.warn("[Auth] Failed to resolve admin status:", err);
          if (active) setIsAdmin(false);
        }
      } else {
        setIsAdmin(false);
      }

      if (active) setLoading(false);
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void syncAuthState(nextSession);
    });

    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      void syncAuthState(initialSession);
    }).catch((err) => {
      console.warn("[Auth] getSession failed:", err);
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      clearTimeout(timeout);
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, loading, isAdmin, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

