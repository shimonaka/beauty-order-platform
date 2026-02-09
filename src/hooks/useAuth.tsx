import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase, isSupabaseConfigured, isDevelopment } from '@/api/client';
import type { User, AuthSession } from '@/types';

interface AuthContextType {
  user: User | null;
  session: AuthSession | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, role: 'salon' | 'dealer', displayName?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  // 開発用
  devLogin: (role: 'salon' | 'dealer') => void;
}

// 開発用ダミーユーザー
const devUsers: Record<string, User> = {
  salon: {
    id: 'dev-salon-001',
    email: 'demo-salon@example.com',
    role: 'salon',
    display_name: 'デモ美容室',
    avatar_url: null,
    line_user_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  dealer: {
    id: 'dev-dealer-001',
    email: 'demo-dealer@example.com',
    role: 'dealer',
    display_name: 'デモディーラー株式会社',
    avatar_url: null,
    line_user_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize auth state
  useEffect(() => {
    const initAuth = async () => {
      // Supabaseが設定されていない開発モードの場合は即座に完了
      if (!isSupabaseConfigured) {
        console.log('Supabase not configured - running in demo mode');
        setIsLoading(false);
        return;
      }

      try {
        const { data: { session: currentSession } } = await supabase.auth.getSession();
        
        if (currentSession) {
          // Get user profile
          const { data: userData, error } = await supabase
            .from('users')
            .select('*')
            .eq('id', currentSession.user.id)
            .single();

          if (userData && !error) {
            setUser(userData);
            setSession({
              access_token: currentSession.access_token,
              refresh_token: currentSession.refresh_token || '',
              expires_at: new Date(currentSession.expires_at! * 1000).toISOString(),
              user: userData,
            });
          }
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();

    // Supabaseが設定されていない場合はリスナーをスキップ
    if (!isSupabaseConfigured) {
      return;
    }

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      if (event === 'SIGNED_IN' && newSession) {
        const { data: userData } = await supabase
          .from('users')
          .select('*')
          .eq('id', newSession.user.id)
          .single();

        if (userData) {
          setUser(userData);
          setSession({
            access_token: newSession.access_token,
            refresh_token: newSession.refresh_token || '',
            expires_at: new Date(newSession.expires_at! * 1000).toISOString(),
            user: userData,
          });
        }
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
        setSession(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      throw new Error(error.message);
    }

    if (data.user) {
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', data.user.id)
        .single();

      if (userError) {
        throw new Error('ユーザー情報の取得に失敗しました');
      }

      setUser(userData);
      setSession({
        access_token: data.session!.access_token,
        refresh_token: data.session!.refresh_token || '',
        expires_at: new Date(data.session!.expires_at! * 1000).toISOString(),
        user: userData,
      });
    }
  };

  const signup = async (
    email: string,
    password: string,
    role: 'salon' | 'dealer',
    displayName?: string
  ) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      throw new Error(error.message);
    }

    if (data.user) {
      // Create user profile
      const { data: userData, error: userError } = await supabase
        .from('users')
        .insert({
          id: data.user.id,
          email,
          role,
          display_name: displayName,
        })
        .select()
        .single();

      if (userError) {
        throw new Error('プロフィールの作成に失敗しました');
      }

      // Create default notification settings
      await supabase.from('notification_settings').insert({
        user_id: data.user.id,
      });

      if (data.session) {
        setUser(userData);
        setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token || '',
          expires_at: new Date(data.session.expires_at! * 1000).toISOString(),
          user: userData,
        });
      }
    }
  };

  const logout = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setSession(null);
  };

  const refreshUser = async () => {
    if (!session || !isSupabaseConfigured) return;

    const { data: userData, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', user?.id)
      .single();

    if (userData && !error) {
      setUser(userData);
    }
  };

  // 開発用: ダミーユーザーでログイン
  const devLogin = (role: 'salon' | 'dealer') => {
    const devUser = devUsers[role];
    setUser(devUser);
    setSession({
      access_token: 'dev-token',
      refresh_token: 'dev-refresh-token',
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      user: devUser,
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isLoading,
        login,
        signup,
        logout,
        refreshUser,
        devLogin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
