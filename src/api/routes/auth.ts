import { Hono } from 'hono';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';

const authRoutes = new Hono();

// Validation schemas
const signupSchema = z.object({
  email: z.string().email('有効なメールアドレスを入力してください'),
  password: z.string().min(8, 'パスワードは8文字以上で入力してください'),
  role: z.enum(['salon', 'dealer']),
  display_name: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email('有効なメールアドレスを入力してください'),
  password: z.string().min(1, 'パスワードを入力してください'),
});

// Helper to get Supabase client
const getSupabaseClient = (c: any) => {
  const supabaseUrl = c.env?.SUPABASE_URL;
  const supabaseServiceKey = c.env?.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase environment variables');
  }

  return createClient(supabaseUrl, supabaseServiceKey);
};

// POST /api/auth/signup
authRoutes.post('/signup', zValidator('json', signupSchema), async (c) => {
  try {
    const { email, password, role, display_name } = c.req.valid('json');
    const supabase = getSupabaseClient(c);

    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError || !authData.user) {
      return c.json({
        success: false,
        error: {
          code: 'SIGNUP_FAILED',
          message: authError?.message || 'アカウントの作成に失敗しました',
        },
      }, 400);
    }

    // Create user profile
    const { data: userData, error: userError } = await supabase
      .from('users')
      .insert({
        id: authData.user.id,
        email,
        role,
        display_name,
      })
      .select()
      .single();

    if (userError) {
      console.error('Error creating user profile:', userError);
      return c.json({
        success: false,
        error: {
          code: 'PROFILE_CREATION_FAILED',
          message: 'プロフィールの作成に失敗しました',
        },
      }, 500);
    }

    // Create default notification settings
    await supabase.from('notification_settings').insert({
      user_id: authData.user.id,
    });

    return c.json({
      success: true,
      data: {
        user: userData,
        session: authData.session ? {
          access_token: authData.session.access_token,
          refresh_token: authData.session.refresh_token,
          expires_at: new Date(authData.session.expires_at! * 1000).toISOString(),
        } : null,
      },
    }, 201);
  } catch (error) {
    console.error('Signup error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// POST /api/auth/login
authRoutes.post('/login', zValidator('json', loginSchema), async (c) => {
  try {
    const { email, password } = c.req.valid('json');
    const supabase = getSupabaseClient(c);

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError || !authData.user) {
      return c.json({
        success: false,
        error: {
          code: 'LOGIN_FAILED',
          message: 'メールアドレスまたはパスワードが正しくありません',
        },
      }, 401);
    }

    // Get user profile
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', authData.user.id)
      .single();

    if (userError || !userData) {
      return c.json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'ユーザー情報が見つかりません',
        },
      }, 404);
    }

    return c.json({
      success: true,
      data: {
        user: userData,
        session: {
          access_token: authData.session.access_token,
          refresh_token: authData.session.refresh_token,
          expires_at: new Date(authData.session.expires_at! * 1000).toISOString(),
        },
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// POST /api/auth/logout
authRoutes.post('/logout', async (c) => {
  try {
    const supabase = getSupabaseClient(c);
    const authHeader = c.req.header('Authorization');

    if (authHeader && authHeader.startsWith('Bearer ')) {
      await supabase.auth.signOut();
    }

    return c.json({
      success: true,
      data: { message: 'ログアウトしました' },
    });
  } catch (error) {
    console.error('Logout error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// GET /api/auth/me
authRoutes.get('/me', async (c) => {
  try {
    const supabase = getSupabaseClient(c);
    const authHeader = c.req.header('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return c.json({
        success: false,
        error: {
          code: 'AUTH_REQUIRED',
          message: '認証が必要です',
        },
      }, 401);
    }

    const token = authHeader.substring(7);
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return c.json({
        success: false,
        error: {
          code: 'AUTH_INVALID_TOKEN',
          message: 'トークンが無効です',
        },
      }, 401);
    }

    // Get user profile with related data
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();

    if (userError || !userData) {
      return c.json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'ユーザー情報が見つかりません',
        },
      }, 404);
    }

    // Get additional profile data based on role
    let profileData = null;
    if (userData.role === 'salon') {
      const { data: salon } = await supabase
        .from('salons')
        .select('*')
        .eq('user_id', user.id)
        .single();
      profileData = salon;
    } else if (userData.role === 'dealer') {
      const { data: dealer } = await supabase
        .from('dealers')
        .select('*')
        .eq('user_id', user.id)
        .single();
      profileData = dealer;
    }

    return c.json({
      success: true,
      data: {
        ...userData,
        profile: profileData,
      },
    });
  } catch (error) {
    console.error('Get me error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

export { authRoutes };
