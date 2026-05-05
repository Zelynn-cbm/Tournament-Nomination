import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AuthContextValue = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isAdmin: boolean;
  signOut: () => Promise<void>;
};

const defaultAuth: AuthContextValue = {
  user: null,
  session: null,
  loading: true,
  isAdmin: false,
  signOut: async () => {},
};
const AuthContext = createContext<AuthContextValue>(defaultAuth);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const ensureUserRow = async (u: User) => {
      try {
        const { data: existing } = await supabase
          .from("users")
          .select("id")
          .eq("id", u.id)
          .maybeSingle();
        if (!existing) {
          const uname =
            (u.user_metadata as any)?.username ||
            (u.email ? u.email.split("@")[0] : "user");
          const dname = (u.user_metadata as any)?.display_name || uname;
          const { error: insErr } = await supabase.from("users").insert({
            id: u.id,
            username: `${uname}_${u.id.slice(0, 4)}`,
            display_name: dname,
          });
          if (insErr) console.warn("[auth] fallback users insert error:", insErr);
          else console.log("[auth] fallback users row created for", u.id);
          // ensure base role
          await supabase.from("user_roles").insert({ user_id: u.id, role: "user" as any }).then(() => {});
          if (u.email?.toLowerCase() === "nomination2305@gmail.com") {
            await supabase.from("user_roles").insert({ user_id: u.id, role: "admin" as any }).then(() => {});
          }
        }
      } catch (e) {
        console.warn("[auth] ensureUserRow exception", e);
      }
    };

    const loadAdmin = async (uid: string) => {
      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", uid)
        .eq("role", "admin")
        .maybeSingle();
      setIsAdmin(!!data);
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      console.log("[auth] event:", event, "user:", newSession?.user?.id ?? null);
      setSession(newSession);
      setUser(newSession?.user ?? null);
      if (newSession?.user) {
        setTimeout(() => {
          ensureUserRow(newSession.user!);
          loadAdmin(newSession.user!.id);
        }, 0);
      } else {
        setIsAdmin(false);
      }
    });

    supabase.auth.getSession().then(({ data: { session: s } }) => {
      console.log("[auth] initial session:", s?.user?.id ?? null);
      setSession(s);
      setUser(s?.user ?? null);
      if (s?.user) {
        ensureUserRow(s.user);
        loadAdmin(s.user.id).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Heartbeat presence
  useEffect(() => {
    if (!user) return;
    const beat = () => {
      supabase.from("users").update({ last_seen: new Date().toISOString() }).eq("id", user.id).then(() => {});
    };
    beat();
    const interval = setInterval(beat, 30_000);
    return () => clearInterval(interval);
  }, [user]);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, isAdmin, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
