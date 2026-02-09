import { Hono } from 'hono';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import type { AuthUser } from '../middleware/auth';
import { requireRole } from '../middleware/auth';

const salonRoutes = new Hono();

// Validation schemas
const updateSalonSchema = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  postal_code: z.string().optional(),
  prefecture: z.string().optional(),
  city: z.string().optional(),
  staff_count: z.number().int().positive().optional(),
  business_hours: z.string().optional(),
  holiday: z.string().optional(),
  notes: z.string().optional(),
});

const createSalonSchema = z.object({
  name: z.string().min(1, '店舗名を入力してください'),
  phone: z.string().optional(),
  address: z.string().optional(),
  postal_code: z.string().optional(),
  prefecture: z.string().optional(),
  city: z.string().optional(),
  staff_count: z.number().int().positive().optional(),
  business_hours: z.string().optional(),
  holiday: z.string().optional(),
});

const querySchema = z.object({
  page: z.string().transform(Number).default('1'),
  limit: z.string().transform(Number).default('20'),
  search: z.string().optional(),
  prefecture: z.string().optional(),
});

// GET /api/salons - 美容室一覧（ディーラー向け）
salonRoutes.get('/', requireRole('dealer', 'admin'), zValidator('query', querySchema), async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;
    const { page, limit, search, prefecture } = c.req.valid('query');

    const offset = (page - 1) * limit;

    // Get dealer ID
    const { data: dealer } = await supabase
      .from('dealers')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!dealer) {
      return c.json({
        success: false,
        error: {
          code: 'DEALER_NOT_FOUND',
          message: 'ディーラー情報が見つかりません',
        },
      }, 404);
    }

    // Get assigned salons
    let query = supabase
      .from('salons')
      .select(`
        *,
        salon_dealers!inner(status)
      `, { count: 'exact' })
      .eq('salon_dealers.dealer_id', dealer.id)
      .eq('salon_dealers.status', 'active');

    // Apply filters
    if (search) {
      query = query.ilike('name', `%${search}%`);
    }
    if (prefecture) {
      query = query.eq('prefecture', prefecture);
    }

    // Apply pagination
    query = query
      .order('name')
      .range(offset, offset + limit - 1);

    const { data: salons, error, count } = await query;

    if (error) {
      console.error('Error fetching salons:', error);
      return c.json({
        success: false,
        error: {
          code: 'FETCH_FAILED',
          message: '美容室一覧の取得に失敗しました',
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
    console.error('Get salons error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// POST /api/salons - 美容室作成（初回登録時）
salonRoutes.post('/', requireRole('salon'), zValidator('json', createSalonSchema), async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;
    const salonData = c.req.valid('json');

    // Check if salon already exists
    const { data: existingSalon } = await supabase
      .from('salons')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (existingSalon) {
      return c.json({
        success: false,
        error: {
          code: 'ALREADY_EXISTS',
          message: '美容室情報は既に登録されています',
        },
      }, 400);
    }

    // Create salon
    const { data: salon, error } = await supabase
      .from('salons')
      .insert({
        user_id: user.id,
        ...salonData,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating salon:', error);
      return c.json({
        success: false,
        error: {
          code: 'CREATE_FAILED',
          message: '美容室の登録に失敗しました',
        },
      }, 500);
    }

    return c.json({
      success: true,
      data: salon,
    }, 201);
  } catch (error) {
    console.error('Create salon error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// GET /api/salons/:id - 美容室詳細取得
salonRoutes.get('/:id', async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;
    const salonId = c.req.param('id');

    const { data: salon, error } = await supabase
      .from('salons')
      .select('*')
      .eq('id', salonId)
      .single();

    if (error || !salon) {
      return c.json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: '美容室が見つかりません',
        },
      }, 404);
    }

    // Verify access permission
    if (user.role === 'salon' && salon.user_id !== user.id) {
      return c.json({
        success: false,
        error: {
          code: 'PERMISSION_DENIED',
          message: 'この美容室情報を閲覧する権限がありません',
        },
      }, 403);
    } else if (user.role === 'dealer') {
      // Check if dealer has relationship with this salon
      const { data: dealer } = await supabase
        .from('dealers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      const { data: relationship } = await supabase
        .from('salon_dealers')
        .select('id')
        .eq('salon_id', salonId)
        .eq('dealer_id', dealer?.id)
        .single();

      if (!relationship) {
        return c.json({
          success: false,
          error: {
            code: 'PERMISSION_DENIED',
            message: 'この美容室情報を閲覧する権限がありません',
          },
        }, 403);
      }
    }

    return c.json({
      success: true,
      data: salon,
    });
  } catch (error) {
    console.error('Get salon error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// PATCH /api/salons/:id - 美容室情報更新
salonRoutes.patch('/:id', requireRole('salon'), zValidator('json', updateSalonSchema), async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;
    const salonId = c.req.param('id');
    const updateData = c.req.valid('json');

    // Verify ownership
    const { data: salon, error: fetchError } = await supabase
      .from('salons')
      .select('id, user_id')
      .eq('id', salonId)
      .single();

    if (fetchError || !salon) {
      return c.json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: '美容室が見つかりません',
        },
      }, 404);
    }

    if (salon.user_id !== user.id) {
      return c.json({
        success: false,
        error: {
          code: 'PERMISSION_DENIED',
          message: 'この美容室情報を更新する権限がありません',
        },
      }, 403);
    }

    // Update salon
    const { data: updatedSalon, error: updateError } = await supabase
      .from('salons')
      .update(updateData)
      .eq('id', salonId)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating salon:', updateError);
      return c.json({
        success: false,
        error: {
          code: 'UPDATE_FAILED',
          message: '美容室情報の更新に失敗しました',
        },
      }, 500);
    }

    return c.json({
      success: true,
      data: updatedSalon,
    });
  } catch (error) {
    console.error('Update salon error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// GET /api/salons/:id/orders - 美容室の発注履歴
salonRoutes.get('/:id/orders', async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;
    const salonId = c.req.param('id');
    const page = parseInt(c.req.query('page') || '1');
    const limit = parseInt(c.req.query('limit') || '20');
    const offset = (page - 1) * limit;

    // Verify access permission (similar to GET /:id)
    // ... (permission check code)

    const { data: orders, error, count } = await supabase
      .from('orders')
      .select(`
        *,
        dealer:dealers(id, company_name, contact_name)
      `, { count: 'exact' })
      .eq('salon_id', salonId)
      .order('ordered_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('Error fetching salon orders:', error);
      return c.json({
        success: false,
        error: {
          code: 'FETCH_FAILED',
          message: '発注履歴の取得に失敗しました',
        },
      }, 500);
    }

    return c.json({
      success: true,
      data: orders,
      meta: {
        page,
        limit,
        total: count || 0,
      },
    });
  } catch (error) {
    console.error('Get salon orders error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// GET /api/salons/:id/order-pattern - 発注パターン取得（Phase 2）
salonRoutes.get('/:id/order-pattern', requireRole('dealer', 'admin'), async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;
    const salonId = c.req.param('id');

    // Get dealer ID
    const { data: dealer } = await supabase
      .from('dealers')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!dealer) {
      return c.json({
        success: false,
        error: {
          code: 'DEALER_NOT_FOUND',
          message: 'ディーラー情報が見つかりません',
        },
      }, 404);
    }

    // Get order pattern
    const { data: pattern, error } = await supabase
      .from('order_patterns')
      .select('*')
      .eq('salon_id', salonId)
      .eq('dealer_id', dealer.id)
      .single();

    if (error) {
      // Pattern might not exist yet
      return c.json({
        success: true,
        data: null,
      });
    }

    // Get order history for chart
    const { data: orders } = await supabase
      .from('orders')
      .select('ordered_at')
      .eq('salon_id', salonId)
      .eq('dealer_id', dealer.id)
      .order('ordered_at', { ascending: true })
      .limit(20);

    // Calculate intervals
    const orderHistory = orders?.map((order, index, arr) => {
      if (index === 0) return { ordered_at: order.ordered_at, interval_days: null };
      const prevDate = new Date(arr[index - 1].ordered_at);
      const currDate = new Date(order.ordered_at);
      const diffDays = Math.round((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
      return { ordered_at: order.ordered_at, interval_days: diffDays };
    }) || [];

    return c.json({
      success: true,
      data: {
        ...pattern,
        order_history: orderHistory,
      },
    });
  } catch (error) {
    console.error('Get order pattern error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

export { salonRoutes };
