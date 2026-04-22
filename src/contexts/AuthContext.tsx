import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { isSupabaseEnabled, supabase } from "@/lib/supabase";

export type UserRole = "admin" | "docente" | "estudiante";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string, role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const DEMO_USERS: Record<UserRole, User> = {
  admin: { id: "1", name: "Carlos Admin", email: "admin@lms.edu", role: "admin" },
  docente: { id: "2", name: "María Docente", email: "docente@lms.edu", role: "docente" },
  estudiante: { id: "3", name: "Juan Estudiante", email: "estudiante@lms.edu", role: "estudiante" },
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("lms_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  const buildAppUser = useCallback((authUser: { id: string; email?: string | null; user_metadata?: Record<string, unknown> }, role: UserRole, fullName?: string | null): User => {
    const nameFromMeta = typeof authUser.user_metadata?.full_name === "string" ? authUser.user_metadata.full_name : null;
    const fallbackName = authUser.email?.split("@")[0] || "Usuario";
    const name = fullName || nameFromMeta || fallbackName;
    return {
      id: authUser.id,
      email: authUser.email || "",
      name,
      role,
      avatar: `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(name + (authUser.email || ""))}`,
    };
  }, []);

  const loadFromSession = useCallback(async () => {
    if (!supabase || !isSupabaseEnabled) {
      setLoading(false);
      return;
    }
    const { data } = await supabase.auth.getSession();
    const sessionUser = data.session?.user;
    if (!sessionUser) {
      setUser(null);
      localStorage.removeItem("lms_user");
      setLoading(false);
      return;
    }

    const profileQuery = await supabase
      .from("profiles")
      .select("role, full_name")
      .eq("id", sessionUser.id)
      .maybeSingle();

    const role = (profileQuery.data?.role as UserRole | undefined) || "estudiante";
    const appUser = buildAppUser(sessionUser, role, profileQuery.data?.full_name);
    setUser(appUser);
    localStorage.setItem("lms_user", JSON.stringify(appUser));
    setLoading(false);
  }, [buildAppUser]);

  useEffect(() => {
    if (!supabase || !isSupabaseEnabled) {
      setLoading(false);
      return;
    }
    void loadFromSession();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      void loadFromSession();
    });
    return () => sub.subscription.unsubscribe();
  }, [loadFromSession]);

  const login = useCallback(async (email: string, password: string, role: UserRole) => {
    if (!email || !password) throw new Error("Correo y contraseña son obligatorios");

    if (!supabase || !isSupabaseEnabled) {
      await new Promise((r) => setTimeout(r, 400));
      const baseUser = DEMO_USERS[role];
      const demoUser = {
        ...baseUser,
        email: email || baseUser.email,
        avatar: `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(baseUser.name + (email || ""))}`,
      };
      setUser(demoUser);
      localStorage.setItem("lms_user", JSON.stringify(demoUser));
      return;
    }

    setLoading(true);
    const signIn = await supabase.auth.signInWithPassword({ email, password });
    let authUser = signIn.data.user;

    if (!authUser && signIn.error) {
      const signUp = await supabase.auth.signUp({
        email,
        password,
        options: { data: { role, full_name: email.split("@")[0] } },
      });
      if (signUp.error || !signUp.data.user) {
        setLoading(false);
        throw signUp.error || signIn.error;
      }
      authUser = signUp.data.user;
    }

    if (!authUser) {
      setLoading(false);
      throw new Error("No se pudo autenticar el usuario");
    }

    await supabase.from("profiles").upsert({
      id: authUser.id,
      email: authUser.email,
      role,
      full_name: authUser.user_metadata?.full_name || email.split("@")[0],
      updated_at: new Date().toISOString(),
    });

    const appUser = buildAppUser(authUser, role);
    setUser(appUser);
    localStorage.setItem("lms_user", JSON.stringify(appUser));

    const baseUser = DEMO_USERS[role];
    await supabase.from("user_sessions").insert({
        user_id: authUser.id,
        email: authUser.email || baseUser.email,
        role,
        created_at: new Date().toISOString(),
      });
    setLoading(false);
  }, [buildAppUser]);

  const logout = useCallback(async () => {
    if (supabase && isSupabaseEnabled) {
      await supabase.auth.signOut();
    }
    setUser(null);
    localStorage.removeItem("lms_user");
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
};
