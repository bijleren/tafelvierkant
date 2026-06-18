import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName: string, extra?: { firstName?: string; lastName?: string; newsletterOptIn?: boolean }) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error as Error | null };
  }

  async function signUp(email: string, password: string, fullName: string, extra?: { firstName?: string; lastName?: string; newsletterOptIn?: boolean }) {
    const metadata: Record<string, unknown> = { newsletter_opt_in: extra?.newsletterOptIn ?? false };
    if (fullName) metadata.full_name = fullName;
    if (extra?.firstName) metadata.first_name = extra.firstName;
    if (extra?.lastName) metadata.last_name = extra.lastName;

    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: metadata } });
    if (error) {
      console.error('[signUp] Supabase error:', error.status, error.message, error);
      return { error: error as Error | null };
    }

    if (data.user) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        email,
        first_name: extra?.firstName ?? '',
        last_name: extra?.lastName ?? '',
        newsletter_opt_in: extra?.newsletterOptIn ?? false,
      }, { onConflict: 'id' });
    }

    return { error: null };
  }

  async function signOut() {
    setUser(null);
    setSession(null);
    await supabase.auth.signOut({ scope: 'local' });
  }

  return (
    <AuthContext.Provider value={{ user, session, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
