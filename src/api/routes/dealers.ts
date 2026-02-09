import { Hono } from 'hono';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import type { AuthUser } from '../middleware/auth';
import { requireRole } from '../middleware/auth';

const dealerRoutes = new Hono();

// Validation schemas
const updateDealerSchema = z.object({
  company_name: z.string().min(1).optional(),
  contact_name: z.string().min(1).optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  address: z.string().optional(),
  postal_code: z.string().optional(),
  prefecture: z.string().optional(),
  city: z.string().optional(),
  business_type: z.string().optional(),
  notes: z.string().optional(),
});

const createDealerSchema = z.object({
  company_name: z.string().min(1, '会社名を入力してください'),
  contact_name: z.string().min(1, '担当者名を入力してください'),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  address: z.string().optional(),
  postal_code: z.string().optional(),
  prefecture: z.string().optional(),
  city: z.string().optional(),
  business_type: z.string().optional(),
});

// GET /api/dealers - ディーラー一覧（美容室向け）
dealerRoutes.get('/', requireRole('salon', 'admin'), async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;

    // Get salon ID
    const { data: salon } = await supabase
      .from('salons')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!salon) {
      return c.json({
        success: false,
        error: {
          code: 'SALON_NOT_FOUND',
          message: '美容室情報が見つかりません',
        },
      }, 404);
    }

    // Get assigned dealers
    const { data: dealers, error } = await supabase
      .from('dealers')
      .select(`
        *,
        salon_dealers!inner(status)
      `)
      .eq('salon_dealers.salon_id', salon.id)
      .eq('salon_dealers.status', 'active')
      .eq('is_active', true)
      .order('company_name');

    if (error) {
      console.error('Error fetching dealers:', error);
      return c.json({
        success: false,
        error: {
          code: 'FETCH_FAILED',
          message: 'ディーラー一覧の取得に失敗しました',
        },
      }, 500);
    }

    return c.json({
      success: true,
      data: dealers,
    });
  } catch (error) {
    console.error('Get dealers error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// POST /api/dealers - ディーラー作成（初回登録時）
dealerRoutes.post('/', requireRole('dealer'), zValidator('json', createDealerSchema), async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;
    const dealerData = c.req.valid('json');

    // Check if dealer already exists
    const { data: existingDealer } = await supabase
      .from('dealers')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (existingDealer) {
      return c.json({
        success: false,
        error: {
          code: 'ALREADY_EXISTS',
          message: 'ディーラー情報は既に登録されています',
        },
      }, 400);
    }

    // Create dealer
    const { data: dealer, error } = await supabase
      .from('dealers')
      .insert({
        user_id: user.id,
        ...dealerData,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating dealer:', error);
      return c.json({
        success: false,
        error: {
          code: 'CREATE_FAILED',
          message: 'ディーラーの登録に失敗しました',
        },
      }, 500);
    }

    return c.json({
      success: true,
      data: dealer,
    }, 201);
  } catch (error) {
    console.error('Create dealer error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// GET /api/dealers/:id - ディーラー詳細取得
dealerRoutes.get('/:id', async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;
    const dealerId = c.req.param('id');

    const { data: dealer, error } = await supabase
      .from('dealers')
      .select('*')
      .eq('id', dealerId)
      .single();

    if (error || !dealer) {
      return c.json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'ディーラーが見つかりません',
        },
      }, 404);
    }

    // Verify access permission
    if (user.role === 'dealer' && dealer.user_id !== user.id) {
      return c.json({
        success: false,
        error: {
          code: 'PERMISSION_DENIED',
          message: 'このディーラー情報を閲覧する権限がありません',
        },
      }, 403);
    } else if (user.role === 'salon') {
      // Check if salon has relationship with this dealer
      const { data: salon } = await supabase
        .from('salons')
        .select('id')
        .eq('user_id', user.id)
        .single();

      const { data: relationship } = await supabase
        .from('salon_dealers')
        .select('id')
        .eq('salon_id', salon?.id)
        .eq('dealer_id', dealerId)
        .single();

      if (!relationship) {
        return c.json({
          success: false,
          error: {
            code: 'PERMISSION_DENIED',
            message: 'このディーラー情報を閲覧する権限がありません',
          },
        }, 403);
      }
    }

    return c.json({
      success: true,
      data: dealer,
    });
  } catch (error) {
    console.error('Get dealer error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// PATCH /api/dealers/:id - ディーラー情報更新
dealerRoutes.patch('/:id', requireRole('dealer'), zValidator('json', updateDealerSchema), async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;
    const dealerId = c.req.param('id');
    const updateData = c.req.valid('json');

    // Verify ownership
    const { data: dealer, error: fetchError } = await supabase
      .from('dealers')
      .select('id, user_id')
      .eq('id', dealerId)
      .single();

    if (fetchError || !dealer) {
      return c.json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'ディーラーが見つかりません',
        },
      }, 404);
    }

    if (dealer.user_id !== user.id) {
      return c.json({
        success: false,
        error: {
          code: 'PERMISSION_DENIED',
          message: 'このディーラー情報を更新する権限がありません',
        },
      }, 403);
    }

    // Update dealer
    const { data: updatedDealer, error: updateError } = await supabase
      .from('dealers')
      .update(updateData)
      .eq('id', dealerId)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating dealer:', updateError);
      return c.json({
        success: false,
        error: {
          code: 'UPDATE_FAILED',
          message: 'ディーラー情報の更新に失敗しました',
        },
      }, 500);
    }

    return c.json({
      success: true,
      data: updatedDealer,
    });
  } catch (error) {
    console.error('Update dealer error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// GET /api/dealers/:id/salons - 担当美容室一覧
dealerRoutes.get('/:id/salons', requireRole('dealer'), async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;
    const dealerId = c.req.param('id');
    const page = parseInt(c.req.query('page') || '1');
    const limit = parseInt(c.req.query('limit') || '20');
    const offset = (page - 1) * limit;

    // Verify ownership
    const { data: dealer } = await supabase
      .from('dealers')
      .select('id, user_id')
      .eq('id', dealerId)
      .single();

    if (!dealer || dealer.user_id !== user.id) {
      return c.json({
        success: false,
        error: {
          code: 'PERMISSION_DENIED',
          message: 'この情報を閲覧する権限がありません',
        },
      }, 403);
    }

    const { data: salons, error, count } = await supabase
      .from('salons')
      .select(`
        *,
        salon_dealers!inner(status, created_at)
      `, { count: 'exact' })
      .eq('salon_dealers.dealer_id', dealerId)
      .eq('salon_dealers.status', 'active')
      .order('name')
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('Error fetching dealer salons:', error);
      return c.json({
        success: false,
        error: {
          code: 'FETCH_FAILED',
          message: '担当美容室の取得に失敗しました',
        },
      }, 500);
    }

    return c.json({
      success: true,
      data: salons,
      meta: {
        page,
        limit,
        total: count || 0,
      },
    });
  } catch (error) {
    console.error('Get dealer salons error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// GET /api/dealers/:id/dashboard - ダッシュボード情報
dealerRoutes.get('/:id/dashboard', requireRole('dealer'), async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;
    const dealerId = c.req.param('id');

    // Verify ownership
    const { data: dealer } = await supabase
      .from('dealers')
      .select('id, user_id')
      .eq('id', dealerId)
      .single();

    if (!dealer || dealer.user_id !== user.id) {
      return c.json({
        success: false,
        error: {
          code: 'PERMISSION_DENIED',
          message: 'この情報を閲覧する権限がありません',
        },
      }, 403);
    }

    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay())).toISOString();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

    // Get salon count
    const { count: salonCount } = await supabase
      .from('salon_dealers')
      .select('id', { count: 'exact', head: true })
      .eq('dealer_id', dealerId)
      .eq('status', 'active');

    // Get order counts
    const { count: ordersToday } = await supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('dealer_id', dealerId)
      .gte('ordered_at', startOfDay);

    const { count: ordersThisWeek } = await supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('dealer_id', dealerId)
      .gte('ordered_at', startOfWeek);

    const { count: ordersThisMonth } = await supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('dealer_id', dealerId)
      .gte('ordered_at', startOfMonth);

    const { count: pendingOrders } = await supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('dealer_id', dealerId)
      .eq('status', 'pending');

    // Get upcoming orders (predicted)
    const { data: upcomingPatterns } = await supabase
      .from('order_patterns')
      .select(`
        salon_id,
        next_predicted_at,
        confidence_score,
        salon:salons(name)
      `)
      .eq('dealer_id', dealerId)
      .not('next_predicted_at', 'is', null)
      .lte('next_predicted_at', new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString())
      .order('next_predicted_at')
      .limit(5);

    const upcomingOrders = upcomingPatterns?.map(pattern => ({
      salon_id: pattern.salon_id,
      salon_name: (pattern.salon as any)?.name || 'Unknown',
      predicted_at: pattern.next_predicted_at,
      confidence_score: pattern.confidence_score,
    })) || [];

    return c.json({
      success: true,
      data: {
        salon_count: salonCount || 0,
        orders_today: ordersToday || 0,
        orders_this_week: ordersThisWeek || 0,
        orders_this_month: ordersThisMonth || 0,
        pending_orders: pendingOrders || 0,
        upcoming_orders: upcomingOrders,
      },
    });
  } catch (error) {
    console.error('Get dealer dashboard error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

export { dealerRoutes };
