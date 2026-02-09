import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/api/client';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/utils/cn';
import { format } from 'date-fns';
import { ja } from 'date-fns/locale';
import { Loader2, Store, Phone, MapPin, Users, ChevronRight, TrendingUp } from 'lucide-react';

export default function DealerSalonListPage() {
  const { user } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['dealer-salons', user?.id],
    queryFn: async () => {
      if (!user) throw new Error('Not authenticated');

      // Get dealer ID
      const { data: dealer } = await supabase
        .from('dealers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!dealer) throw new Error('Dealer not found');

      // Get assigned salons with order statistics
      const { data: salons, error } = await supabase
        .from('salons')
        .select(`
          *,
          salon_dealers!inner(status, created_at)
        `)
        .eq('salon_dealers.dealer_id', dealer.id)
        .eq('salon_dealers.status', 'active')
        .order('name');

      if (error) throw error;

      // Get order patterns for each salon
      const salonsWithStats = await Promise.all(
        (salons || []).map(async (salon) => {
          // Get recent order count
          const { count: orderCount } = await supabase
            .from('orders')
            .select('id', { count: 'exact', head: true })
            .eq('salon_id', salon.id)
            .eq('dealer_id', dealer.id);

          // Get last order date
          const { data: lastOrder } = await supabase
            .from('orders')
            .select('ordered_at')
            .eq('salon_id', salon.id)
            .eq('dealer_id', dealer.id)
            .order('ordered_at', { ascending: false })
            .limit(1)
            .single();

          // Get order pattern
          const { data: pattern } = await supabase
            .from('order_patterns')
            .select('avg_interval_days, next_predicted_at')
            .eq('salon_id', salon.id)
            .eq('dealer_id', dealer.id)
            .single();

          return {
            ...salon,
            orderCount: orderCount || 0,
            lastOrderAt: lastOrder?.ordered_at,
            avgIntervalDays: pattern?.avg_interval_days,
            nextPredictedAt: pattern?.next_predicted_at,
          };
        })
      );

      return salonsWithStats;
    },
    enabled: !!user,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="animate-spin text-dealer-500" size={32} />
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">担当店舗</h1>
        <p className="text-gray-600 mt-1">
          担当している美容室の一覧です（{data?.length || 0}店舗）
        </p>
      </div>

      {/* Salon list */}
      <div className="space-y-4">
        {data && data.length > 0 ? (
          data.map((salon) => (
            <div
              key={salon.id}
              className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 lg:p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Salon info */}
                <div className="flex items-start space-x-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-dealer-100 to-dealer-200 rounded-xl flex items-center justify-center flex-shrink-0">
                    <Store className="text-dealer-600" size={28} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg text-gray-900">
                      {salon.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
                      {salon.phone && (
                        <a
                          href={`tel:${salon.phone}`}
                          className="flex items-center space-x-1 text-sm text-gray-500 hover:text-dealer-600"
                        >
                          <Phone size={14} />
                          <span>{salon.phone}</span>
                        </a>
                      )}
                      {(salon.prefecture || salon.city) && (
                        <span className="flex items-center space-x-1 text-sm text-gray-500">
                          <MapPin size={14} />
                          <span>
                            {salon.prefecture}
                            {salon.city}
                          </span>
                        </span>
                      )}
                      {salon.staff_count && (
                        <span className="flex items-center space-x-1 text-sm text-gray-500">
                          <Users size={14} />
                          <span>{salon.staff_count}名</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="flex items-center space-x-6 flex-shrink-0">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-gray-900">
                      {salon.orderCount}
                    </p>
                    <p className="text-xs text-gray-500">累計発注</p>
                  </div>
                  {salon.avgIntervalDays && (
                    <div className="text-center">
                      <p className="text-2xl font-bold text-dealer-600">
                        {Math.round(salon.avgIntervalDays)}
                      </p>
                      <p className="text-xs text-gray-500">平均間隔(日)</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Additional info */}
              <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center space-x-4 text-sm">
                  {salon.lastOrderAt && (
                    <span className="text-gray-500">
                      最終発注:{' '}
                      {format(new Date(salon.lastOrderAt), 'M月d日', {
                        locale: ja,
                      })}
                    </span>
                  )}
                  {salon.nextPredictedAt && (
                    <span className="flex items-center space-x-1 text-dealer-600">
                      <TrendingUp size={14} />
                      <span>
                        次回予測:{' '}
                        {format(new Date(salon.nextPredictedAt), 'M月d日頃', {
                          locale: ja,
                        })}
                      </span>
                    </span>
                  )}
                </div>
                <button className="flex items-center space-x-1 text-sm text-dealer-600 hover:text-dealer-700">
                  <span>詳細を見る</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
            <Store className="mx-auto text-gray-300" size={48} />
            <p className="mt-4 text-gray-500">担当店舗がありません</p>
          </div>
        )}
      </div>
    </div>
  );
}
