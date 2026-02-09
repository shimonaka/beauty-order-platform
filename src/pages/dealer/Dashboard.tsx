import { useQuery } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '@/api/client';
import { useAuth } from '@/hooks/useAuth';
import { getDemoOrdersWithDetails, getDemoSalons } from '@/utils/demoStorage';
import { 
  Store, 
  ShoppingBag, 
  Clock, 
  TrendingUp,
  Loader2,
  Bell,
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import { cn } from '@/utils/cn';
import { format, formatDistanceToNow } from 'date-fns';
import { ja } from 'date-fns/locale';
import { Link } from 'react-router-dom';

export default function DealerDashboardPage() {
  const { user } = useAuth();

  // Fetch dashboard data
  const { data: dashboard, isLoading, refetch } = useQuery({
    queryKey: ['dealer-dashboard', user?.id],
    queryFn: async () => {
      if (!user) throw new Error('Not authenticated');

      // デモモード
      if (!isSupabaseConfigured) {
        const orders = getDemoOrdersWithDetails({ dealerId: 'demo-dealer-001' });
        const salons = getDemoSalons();
        
        const now = new Date();
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        const ordersToday = orders.filter(o => new Date(o.ordered_at) >= startOfDay).length;
        const ordersThisMonth = orders.filter(o => new Date(o.ordered_at) >= startOfMonth).length;
        const pendingOrders = orders.filter(o => o.status === 'pending').length;
        const recentPendingOrders = orders.filter(o => o.status === 'pending').slice(0, 5);

        return {
          salonCount: salons.length,
          ordersToday,
          ordersThisMonth,
          pendingOrders,
          recentOrders: recentPendingOrders,
          upcomingOrders: [],
        };
      }

      // 本番モード（Supabase）
      // Get dealer ID
      const { data: dealer } = await supabase
        .from('dealers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!dealer) throw new Error('Dealer not found');

      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay())).toISOString();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

      // Get counts
      const [
        { count: salonCount },
        { count: ordersToday },
        { count: ordersThisMonth },
        { count: pendingOrders },
      ] = await Promise.all([
        supabase
          .from('salon_dealers')
          .select('id', { count: 'exact', head: true })
          .eq('dealer_id', dealer.id)
          .eq('status', 'active'),
        supabase
          .from('orders')
          .select('id', { count: 'exact', head: true })
          .eq('dealer_id', dealer.id)
          .gte('ordered_at', startOfDay),
        supabase
          .from('orders')
          .select('id', { count: 'exact', head: true })
          .eq('dealer_id', dealer.id)
          .gte('ordered_at', startOfMonth),
        supabase
          .from('orders')
          .select('id', { count: 'exact', head: true })
          .eq('dealer_id', dealer.id)
          .eq('status', 'pending'),
      ]);

      // Get recent pending orders
      const { data: recentOrders } = await supabase
        .from('orders')
        .select(`
          *,
          salon:salons(id, name, phone)
        `)
        .eq('dealer_id', dealer.id)
        .eq('status', 'pending')
        .order('ordered_at', { ascending: false })
        .limit(5);

      // Get upcoming orders (predicted)
      const { data: upcomingPatterns } = await supabase
        .from('order_patterns')
        .select(`
          salon_id,
          next_predicted_at,
          confidence_score,
          salon:salons(name)
        `)
        .eq('dealer_id', dealer.id)
        .not('next_predicted_at', 'is', null)
        .lte('next_predicted_at', new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString())
        .order('next_predicted_at')
        .limit(5);

      return {
        salonCount: salonCount || 0,
        ordersToday: ordersToday || 0,
        ordersThisMonth: ordersThisMonth || 0,
        pendingOrders: pendingOrders || 0,
        recentOrders: recentOrders || [],
        upcomingOrders: upcomingPatterns?.map(p => ({
          salonId: p.salon_id,
          salonName: (p.salon as any)?.name || 'Unknown',
          predictedAt: p.next_predicted_at,
          confidenceScore: p.confidence_score,
        })) || [],
      };
    },
    enabled: !!user,
    refetchInterval: 5000, // 5秒ごとに自動更新（デモ用）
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">ダッシュボード</h1>
          <p className="text-gray-600 mt-1">
            {format(new Date(), 'yyyy年M月d日（E）', { locale: ja })}
          </p>
        </div>
        <button
          onClick={() => refetch()}
          className="flex items-center space-x-2 px-4 py-2 bg-dealer-50 text-dealer-700 rounded-lg hover:bg-dealer-100 transition-colors"
        >
          <RefreshCw size={16} />
          <span className="text-sm font-medium">更新</span>
        </button>
      </div>

      {/* Demo mode notice */}
      {!isSupabaseConfigured && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <p className="text-sm text-amber-800">
            <span className="font-medium">デモモード:</span> 美容室から発注が届くとここに表示されます。
            別のブラウザタブで「美容室として」ログインして発注を試してみてください。
          </p>
        </div>
      )}

      {/* Stats cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Store}
          label="担当店舗数"
          value={dashboard?.salonCount || 0}
          color="dealer"
        />
        <StatCard
          icon={Clock}
          label="未処理発注"
          value={dashboard?.pendingOrders || 0}
          color="yellow"
          highlight={dashboard?.pendingOrders ? dashboard.pendingOrders > 0 : false}
        />
        <StatCard
          icon={ShoppingBag}
          label="本日の発注"
          value={dashboard?.ordersToday || 0}
          color="blue"
        />
        <StatCard
          icon={TrendingUp}
          label="今月の発注"
          value={dashboard?.ordersThisMonth || 0}
          color="green"
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Pending orders */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">未処理の発注</h2>
            <Link
              to="/dealer/orders"
              className="text-sm text-dealer-600 hover:text-dealer-700 flex items-center"
            >
              すべて見る
              <ChevronRight size={16} />
            </Link>
          </div>

          {dashboard?.recentOrders && dashboard.recentOrders.length > 0 ? (
            <div className="space-y-3">
              {dashboard.recentOrders.map((order: any) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between p-4 rounded-xl bg-yellow-50 border border-yellow-100 animate-fade-in"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                      <Bell className="text-yellow-600" size={20} />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        {order.salon?.name || '美容室'}
                      </p>
                      <p className="text-sm text-gray-500">
                        {formatDistanceToNow(new Date(order.ordered_at), {
                          addSuffix: true,
                          locale: ja,
                        })}
                      </p>
                      {order.note && (
                        <p className="text-xs text-gray-500 mt-1 truncate max-w-[200px]">
                          メモ: {order.note}
                        </p>
                      )}
                    </div>
                  </div>
                  <Link
                    to="/dealer/orders"
                    className="px-3 py-1.5 bg-yellow-100 hover:bg-yellow-200 text-yellow-800 rounded-lg text-sm font-medium transition-colors"
                  >
                    確認
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Clock className="mx-auto text-gray-300" size={40} />
              <p className="mt-2">未処理の発注はありません</p>
              <p className="text-sm mt-1">新しい発注が届くとここに表示されます</p>
            </div>
          )}
        </div>

        {/* Upcoming orders prediction */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">発注予測</h2>
            <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
              今後7日間
            </span>
          </div>

          {dashboard?.upcomingOrders && dashboard.upcomingOrders.length > 0 ? (
            <div className="space-y-3">
              {dashboard.upcomingOrders.map((prediction: any, index: number) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-4 rounded-xl bg-dealer-50 border border-dealer-100"
                >
                  <div>
                    <p className="font-medium text-gray-900">
                      {prediction.salonName}
                    </p>
                    <p className="text-sm text-gray-500">
                      {format(new Date(prediction.predictedAt), 'M月d日頃', {
                        locale: ja,
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-dealer-600 font-medium">
                      予測精度
                    </span>
                    <p className="text-lg font-bold text-dealer-700">
                      {Math.round((prediction.confidenceScore || 0) * 100)}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <TrendingUp className="mx-auto text-gray-300" size={40} />
              <p className="mt-2">発注予測データがありません</p>
              <p className="text-sm">発注履歴が蓄積されると予測が表示されます</p>
              {!isSupabaseConfigured && (
                <p className="text-xs text-gray-400 mt-2">
                  （Phase 2機能 - デモでは未実装）
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
  highlight = false,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  value: number;
  color: 'dealer' | 'yellow' | 'blue' | 'green';
  highlight?: boolean;
}) {
  const colorClasses = {
    dealer: 'bg-dealer-50 text-dealer-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
  };

  return (
    <div
      className={cn(
        'bg-white rounded-2xl shadow-sm border p-4 lg:p-6 transition-all',
        highlight ? 'border-yellow-300 bg-yellow-50/50 animate-pulse-subtle' : 'border-gray-100'
      )}
    >
      <div className="flex items-center space-x-3">
        <div
          className={cn(
            'w-10 h-10 rounded-xl flex items-center justify-center',
            colorClasses[color]
          )}
        >
          <Icon size={20} />
        </div>
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  );
}
