import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '@/api/client';
import { useAuth } from './useAuth';
import { 
  getDemoOrdersWithDetails, 
  createDemoOrder, 
  updateDemoOrderStatus,
  initDemoData,
  TOPY_DEALER,
} from '@/utils/demoStorage';
import type { OrderWithDetails, CreateOrderInput, OrderStatus } from '@/types';

// 初期化
if (!isSupabaseConfigured) {
  initDemoData();
}

// Fetch orders
export function useOrders(filters?: {
  status?: OrderStatus;
  page?: number;
  limit?: number;
}) {
  const { user } = useAuth();
  const page = filters?.page || 1;
  const limit = filters?.limit || 20;

  return useQuery({
    queryKey: ['orders', filters, user?.id],
    queryFn: async () => {
      if (!user) throw new Error('Not authenticated');

      // デモモード
      if (!isSupabaseConfigured) {
        const demoFilters: any = {};
        
        // 美容室ユーザーは自分の発注のみ
        if (user.role === 'salon') {
          demoFilters.salonId = 'demo-salon-001';
        }
        // ディーラーはすべての発注を見れる（トピー商事固定なので）
        
        if (filters?.status) {
          demoFilters.status = filters.status;
        }
        
        const orders = getDemoOrdersWithDetails(demoFilters);
        const start = (page - 1) * limit;
        const paginatedOrders = orders.slice(start, start + limit);
        
        return {
          orders: paginatedOrders as OrderWithDetails[],
          total: orders.length,
          page,
          limit,
        };
      }

      // 本番モード（Supabase）
      const offset = (page - 1) * limit;

      let query = supabase
        .from('orders')
        .select(`
          *,
          salon:salons(id, name, phone),
          dealer:dealers(id, company_name, contact_name)
        `, { count: 'exact' });

      // Filter based on user role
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
        }
      }

      // Apply status filter
      if (filters?.status) {
        query = query.eq('status', filters.status);
      }

      // Apply pagination
      query = query
        .order('ordered_at', { ascending: false })
        .range(offset, offset + limit - 1);

      const { data, error, count } = await query;

      if (error) throw error;

      return {
        orders: data as OrderWithDetails[],
        total: count || 0,
        page,
        limit,
      };
    },
    enabled: !!user,
  });
}

// Create order（トピー商事専用）
export function useCreateOrder() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (input: CreateOrderInput) => {
      if (!user) throw new Error('Not authenticated');

      // デモモード（トピー商事固定）
      if (!isSupabaseConfigured) {
        const order = createDemoOrder('demo-salon-001', input.note);
        return order;
      }

      // 本番モード
      const { data: salon } = await supabase
        .from('salons')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!salon) throw new Error('美容室情報が見つかりません');

      // トピー商事のディーラーIDを取得（固定）
      const { data: dealer } = await supabase
        .from('dealers')
        .select('id')
        .eq('company_name', 'トピー商事')
        .single();

      if (!dealer) throw new Error('トピー商事の情報が見つかりません');

      const { data, error } = await supabase
        .from('orders')
        .insert({
          salon_id: salon.id,
          dealer_id: dealer.id,
          note: input.note,
          status: 'pending',
        })
        .select(`
          *,
          dealer:dealers(id, company_name, contact_name)
        `)
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

// Update order status
export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ orderId, status }: { orderId: string; status: OrderStatus }) => {
      // デモモード
      if (!isSupabaseConfigured) {
        const order = updateDemoOrderStatus(orderId, status);
        if (!order) throw new Error('Order not found');
        return order;
      }

      // 本番モード
      const updateData: Record<string, any> = { status };
      const now = new Date().toISOString();

      if (status === 'confirmed') {
        updateData.confirmed_at = now;
      }

      const { data, error } = await supabase
        .from('orders')
        .update(updateData)
        .eq('id', orderId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

// トピー商事の情報を取得（デモ用）
export function useDealers() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['dealers'],
    queryFn: async () => {
      // トピー商事のみ返す
      return [TOPY_DEALER];
    },
    enabled: !!user && user.role === 'salon',
  });
}
