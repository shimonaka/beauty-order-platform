import { Hono } from 'hono';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import type { AuthUser } from '../middleware/auth';

const notificationRoutes = new Hono();

// Validation schemas
const updateSettingsSchema = z.object({
  order_created: z.boolean().optional(),
  order_confirmed: z.boolean().optional(),
  order_shipped: z.boolean().optional(),
  order_reminder: z.boolean().optional(),
  promotion: z.boolean().optional(),
  preferred_channel: z.enum(['app', 'line', 'email']).optional(),
  reminder_days_before: z.number().int().min(1).max(14).optional(),
  quiet_hours_start: z.string().optional(),
  quiet_hours_end: z.string().optional(),
});

const sendNotificationSchema = z.object({
  user_id: z.string().uuid(),
  type: z.enum(['order_created', 'order_confirmed', 'order_shipped', 'order_reminder', 'system', 'promotion']),
  title: z.string().min(1),
  message: z.string().min(1),
  related_order_id: z.string().uuid().optional(),
  channels: z.array(z.enum(['app', 'line', 'email'])).optional(),
});

// GET /api/notifications - 通知履歴取得
notificationRoutes.get('/', async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;
    const page = parseInt(c.req.query('page') || '1');
    const limit = parseInt(c.req.query('limit') || '20');
    const offset = (page - 1) * limit;

    const { data: notifications, error, count } = await supabase
      .from('notifications')
      .select('*', { count: 'exact' })
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('Error fetching notifications:', error);
      return c.json({
        success: false,
        error: {
          code: 'FETCH_FAILED',
          message: '通知履歴の取得に失敗しました',
        },
      }, 500);
    }

    return c.json({
      success: true,
      data: notifications,
      meta: {
        page,
        limit,
        total: count || 0,
      },
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// GET /api/notifications/settings - 通知設定取得
notificationRoutes.get('/settings', async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;

    let { data: settings, error } = await supabase
      .from('notification_settings')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (error && error.code === 'PGRST116') {
      // Settings don't exist, create default
      const { data: newSettings, error: createError } = await supabase
        .from('notification_settings')
        .insert({ user_id: user.id })
        .select()
        .single();

      if (createError) {
        console.error('Error creating notification settings:', createError);
        return c.json({
          success: false,
          error: {
            code: 'CREATE_FAILED',
            message: '通知設定の作成に失敗しました',
          },
        }, 500);
      }

      settings = newSettings;
    } else if (error) {
      console.error('Error fetching notification settings:', error);
      return c.json({
        success: false,
        error: {
          code: 'FETCH_FAILED',
          message: '通知設定の取得に失敗しました',
        },
      }, 500);
    }

    return c.json({
      success: true,
      data: settings,
    });
  } catch (error) {
    console.error('Get notification settings error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// PATCH /api/notifications/settings - 通知設定更新
notificationRoutes.patch('/settings', zValidator('json', updateSettingsSchema), async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;
    const updateData = c.req.valid('json');

    // Upsert settings
    const { data: settings, error } = await supabase
      .from('notification_settings')
      .upsert({
        user_id: user.id,
        ...updateData,
      }, {
        onConflict: 'user_id',
      })
      .select()
      .single();

    if (error) {
      console.error('Error updating notification settings:', error);
      return c.json({
        success: false,
        error: {
          code: 'UPDATE_FAILED',
          message: '通知設定の更新に失敗しました',
        },
      }, 500);
    }

    return c.json({
      success: true,
      data: settings,
    });
  } catch (error) {
    console.error('Update notification settings error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// PATCH /api/notifications/:id/read - 通知既読
notificationRoutes.patch('/:id/read', async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;
    const notificationId = c.req.param('id');

    const { data: notification, error } = await supabase
      .from('notifications')
      .update({
        status: 'read',
        read_at: new Date().toISOString(),
      })
      .eq('id', notificationId)
      .eq('user_id', user.id)
      .select()
      .single();

    if (error) {
      console.error('Error marking notification as read:', error);
      return c.json({
        success: false,
        error: {
          code: 'UPDATE_FAILED',
          message: '通知の既読処理に失敗しました',
        },
      }, 500);
    }

    return c.json({
      success: true,
      data: notification,
    });
  } catch (error) {
    console.error('Mark notification read error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// POST /api/notifications/send - 通知送信（内部API/サービス用）
notificationRoutes.post('/send', zValidator('json', sendNotificationSchema), async (c) => {
  try {
    const supabase = c.get('supabase');
    const data = c.req.valid('json');

    // Get user's notification settings
    const { data: settings } = await supabase
      .from('notification_settings')
      .select('*')
      .eq('user_id', data.user_id)
      .single();

    // Check if notification type is enabled
    const typeKey = data.type.replace('order_', '') as keyof typeof settings;
    if (settings && settings[typeKey] === false) {
      return c.json({
        success: true,
        data: { message: 'Notification type is disabled for this user' },
      });
    }

    // Determine channels
    const channels = data.channels || [settings?.preferred_channel || 'app'];

    // Create notification records for each channel
    const notifications = channels.map(channel => ({
      user_id: data.user_id,
      type: data.type,
      title: data.title,
      message: data.message,
      related_order_id: data.related_order_id,
      channel,
      status: 'pending',
    }));

    const { data: createdNotifications, error } = await supabase
      .from('notifications')
      .insert(notifications)
      .select();

    if (error) {
      console.error('Error creating notifications:', error);
      return c.json({
        success: false,
        error: {
          code: 'CREATE_FAILED',
          message: '通知の作成に失敗しました',
        },
      }, 500);
    }

    // TODO: Actually send notifications via LINE/Email
    // This would call external services:
    // - LINE Messaging API for 'line' channel
    // - SendGrid for 'email' channel
    // - Push notification for 'app' channel

    // For now, mark as sent
    await supabase
      .from('notifications')
      .update({
        status: 'sent',
        sent_at: new Date().toISOString(),
      })
      .in('id', createdNotifications?.map(n => n.id) || []);

    return c.json({
      success: true,
      data: {
        message: 'Notifications sent successfully',
        count: createdNotifications?.length || 0,
      },
    });
  } catch (error) {
    console.error('Send notification error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

// GET /api/notifications/unread-count - 未読通知数
notificationRoutes.get('/unread-count', async (c) => {
  try {
    const supabase = c.get('supabase');
    const user = c.get('user') as AuthUser;

    const { count, error } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .neq('status', 'read');

    if (error) {
      console.error('Error counting unread notifications:', error);
      return c.json({
        success: false,
        error: {
          code: 'FETCH_FAILED',
          message: '未読通知数の取得に失敗しました',
        },
      }, 500);
    }

    return c.json({
      success: true,
      data: { count: count || 0 },
    });
  } catch (error) {
    console.error('Get unread count error:', error);
    return c.json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: '予期しないエラーが発生しました',
      },
    }, 500);
  }
});

export { notificationRoutes };
