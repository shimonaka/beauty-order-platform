import { Context, Next } from 'hono';
import { createClient } from '@supabase/supabase-js';

// Get Supabase credentials from environment
const getSupabaseClient = (c: Context) => {
  const supabaseUrl = c.env?.SUPABASE_URL;
  const supabaseServiceKey = c.env?.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase environment variables');
  }

  return createClient(supabaseUrl, supabaseServiceKey);
};

export interface AuthUser {
  id: string;
  email: string;
  role: 'salon' | 'dealer' | 'admin';
}

// Extend Hono context with user
declare module 'hono' {
  interface ContextVariableMap {
    user: AuthUser;
    supabase: ReturnType<typeof createClient>;
  }
}

export const authMiddleware = async (c: Context, next: Next) => {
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

  try {
    const supabase = getSupabaseClient(c);
    c.set('supabase', supabase);

    // Verify the JWT token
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

    // Get user details from our users table
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('id, email, role')
      .eq('id', user.id)
      .single();

    if (userError || !userData) {
      return c.json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'ユーザーが見つかりません',
        },
      }, 401);
    }

    // Set user in context
    c.set('user', userData as AuthUser);

    await next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return c.json({
      success: false,
      error: {
        code: 'AUTH_ERROR',
        message: '認証エラーが発生しました',
      },
    }, 401);
  }
};

// Role-based access control middleware
export const requireRole = (...roles: ('salon' | 'dealer' | 'admin')[]) => {
  return async (c: Context, next: Next) => {
    const user = c.get('user');

    if (!user || !roles.includes(user.role)) {
      return c.json({
        success: false,
        error: {
          code: 'PERMISSION_DENIED',
          message: 'この操作を行う権限がありません',
        },
      }, 403);
    }

    await next();
  };
};
