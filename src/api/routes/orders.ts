import { Hono } from 'hono';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import type { AuthUser } from '../middleware/auth';

const orderRoutes = new Hono();

// Validation schemas
const createOrderSchema = z.object({
  dealer_id: z.string().uuid('有効なディーラーIDを指定してください'),
  note: z.string().optional(),
  items: z.array(z.object({
    product_id: z.string().uuid().optional(),
    product_name: z.string().optional(),
    quantity: z.number().int().positive(),
    notes: z.string().optional(),
  })).optional(),
});

const updateStatusSchema = z.object({
  status: z.enum(['confirmed', 'processing', 'shipped', 'delivered', 'cancelled']),
});

const querySchema = z.object({
  page: z.string().transform(Number).default('1'),
  limit: z.string().transform(Number).default('20'),
  status: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  salon_id: z.string().uuid().optional(),
});

// GET /api/orders - 発注一覧取得
orderRoutes.get('/', zValidator('query', querySchema), async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;
    const { page, limit, status, from, to, salon_id } = c.req.valid('query');

    const offset = (page - 1) * limit;

    // Build query based on user role
    let query = supabase
      .from('orders')
      .select(`
        *,
        salon:salons(id, name, phone),
        dealer:dealers(id, company_name, contact_name)
      `, { count: 'exact' });

    // Filter by role
    if (user.role === 'salon') {
      const { data: salon } = await supabase
        .from('salons')
        .select('id')
        .eq('user_id', user.id)
        .single();
      
      if (salon) {
        query = query.eq('salon_id', salon.id);
      }
    } else if (user.role === 'dealer') {
      const { data: dealer } = await supabase
        .from('dealers')
        .select('id')
        .eq('user_id', user.id)
        .single();
      
      if (dealer) {
        query = query.eq('dealer_id', dealer.id);
        if (salon_id) {
          query = query.eq('salon_id', salon_id);
        }
      }
    }

    // Apply filters
    if (status) {
      query = query.eq('status', status);
    }
    if (from) {
      query = query.gte('ordered_at', from);
    }
    if (to) {
      query = query.lte('ordered_at', to);
    }

    // Apply pagination and sorting
    query = query
      .order('ordered_at', { ascending: false })
      .range(offset, offset + limit - 1);

    const { data: orders, error, count } = await query;

    if (error) {
      console.error('Error fetching orders:', error);
      return c.json({
        success: false,
        error: {
          code: 'FETCH_FAILED',
          message: '発注一覧の取得に失敗しました',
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
    console.error('Get orders error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// POST /api/orders - 新規発注作成
orderRoutes.post('/', zValidator('json', createOrderSchema), async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;
    const orderData = c.req.valid('json');

    // Only salons can create orders
    if (user.role !== 'salon') {
      return c.json({
        success: false,
        error: {
          code: 'PERMISSION_DENIED',
          message: '美容室アカウントのみ発注可能です',
        },
      }, 403);
    }

    // Get salon ID
    const { data: salon, error: salonError } = await supabase
      .from('salons')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (salonError || !salon) {
      return c.json({
        success: false,
        error: {
          code: 'SALON_NOT_FOUND',
          message: '美容室情報が見つかりません',
        },
      }, 404);
    }

    // Verify salon-dealer relationship
    const { data: relationship, error: relError } = await supabase
      .from('salon_dealers')
      .select('id')
      .eq('salon_id', salon.id)
      .eq('dealer_id', orderData.dealer_id)
      .eq('status', 'active')
      .single();

    if (relError || !relationship) {
      return c.json({
        success: false,
        error: {
          code: 'INVALID_DEALER',
          message: 'このディーラーとは取引関係がありません',
        },
      }, 400);
    }

    // Create order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        salon_id: salon.id,
        dealer_id: orderData.dealer_id,
        note: orderData.note,
        status: 'pending',
      })
      .select(`
        *,
        dealer:dealers(id, company_name, contact_name, email)
      `)
      .single();

    if (orderError) {
      console.error('Error creating order:', orderError);
      return c.json({
        success: false,
        error: {
          code: 'CREATE_FAILED',
          message: '発注の作成に失敗しました',
        },
      }, 500);
    }

    // Create order items if provided
    if (orderData.items && orderData.items.length > 0) {
      const orderItems = orderData.items.map(item => ({
        order_id: order.id,
        product_id: item.product_id,
        product_name: item.product_name || 'Unknown Product',
        quantity: item.quantity,
        notes: item.notes,
      }));

      await supabase.from('order_items').insert(orderItems);
    }

    // TODO: Send notification to dealer
    // This will be implemented in the notification service

    return c.json({
      success: true,
      data: order,
    }, 201);
  } catch (error) {
    console.error('Create order error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// GET /api/orders/:id - 発注詳細取得
orderRoutes.get('/:id', async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;
    const orderId = c.req.param('id');

    const { data: order, error } = await supabase
      .from('orders')
      .select(`
        *,
        salon:salons(*),
        dealer:dealers(*),
        items:order_items(*)
      `)
      .eq('id', orderId)
      .single();

    if (error || !order) {
      return c.json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: '発注が見つかりません',
        },
      }, 404);
    }

    // Verify access permission
    if (user.role === 'salon') {
      const { data: salon } = await supabase
        .from('salons')
        .select('id')
        .eq('user_id', user.id)
        .single();
      
      if (salon?.id !== order.salon_id) {
        return c.json({
          success: false,
          error: {
            code: 'PERMISSION_DENIED',
            message: 'この発注を閲覧する権限がありません',
          },
        }, 403);
      }
    } else if (user.role === 'dealer') {
      const { data: dealer } = await supabase
        .from('dealers')
        .select('id')
        .eq('user_id', user.id)
        .single();
      
      if (dealer?.id !== order.dealer_id) {
        return c.json({
          success: false,
          error: {
            code: 'PERMISSION_DENIED',
            message: 'この発注を閲覧する権限がありません',
          },
        }, 403);
      }
    }

    return c.json({
      success: true,
      data: order,
    });
  } catch (error) {
    console.error('Get order error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// PATCH /api/orders/:id/status - ステータス更新
orderRoutes.patch('/:id/status', zValidator('json', updateStatusSchema), async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;
    const orderId = c.req.param('id');
    const { status } = c.req.valid('json');

    // Only dealers can update order status
    if (user.role !== 'dealer') {
      return c.json({
        success: false,
        error: {
          code: 'PERMISSION_DENIED',
          message: 'ディーラーアカウントのみステータスを更新できます',
        },
      }, 403);
    }

    // Get dealer ID
    const { data: dealer, error: dealerError } = await supabase
      .from('dealers')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (dealerError || !dealer) {
      return c.json({
        success: false,
        error: {
          code: 'DEALER_NOT_FOUND',
          message: 'ディーラー情報が見つかりません',
        },
      }, 404);
    }

    // Get current order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .eq('dealer_id', dealer.id)
      .single();

    if (orderError || !order) {
      return c.json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: '発注が見つかりません',
        },
      }, 404);
    }

    // Validate status transition
    const validTransitions: Record<string, string[]> = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['processing', 'cancelled'],
      processing: ['shipped'],
      shipped: ['delivered'],
      delivered: [],
      cancelled: [],
    };

    if (!validTransitions[order.status]?.includes(status)) {
      return c.json({
        success: false,
        error: {
          code: 'INVALID_STATUS_TRANSITION',
          message: `${order.status}から${status}への変更はできません`,
        },
      }, 400);
    }

    // Update status with timestamp
    const updateData: Record<string, any> = { status };
    const now = new Date().toISOString();
    
    switch (status) {
      case 'confirmed':
        updateData.confirmed_at = now;
        break;
      case 'shipped':
        updateData.shipped_at = now;
        break;
      case 'delivered':
        updateData.delivered_at = now;
        break;
    }

    const { data: updatedOrder, error: updateError } = await supabase
      .from('orders')
      .update(updateData)
      .eq('id', orderId)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating order status:', updateError);
      return c.json({
        success: false,
        error: {
          code: 'UPDATE_FAILED',
          message: 'ステータスの更新に失敗しました',
        },
      }, 500);
    }

    // TODO: Send notification to salon
    // This will be implemented in the notification service

    return c.json({
      success: true,
      data: updatedOrder,
    });
  } catch (error) {
    console.error('Update order status error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

export { orderRoutes };
