import { useState } from 'react';
import { useOrders, useUpdateOrderStatus } from '@/hooks/useOrders';
import { isSupabaseConfigured } from '@/api/client';
import { cn } from '@/utils/cn';
import { format } from 'date-fns';
import { ja } from 'date-fns/locale';
import { Loader2, Bell, Check, CheckCircle, RefreshCw } from 'lucide-react';
import type { OrderStatus } from '@/types';

const statusFilters: { value: OrderStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'すべて' },
  { value: 'pending', label: '未確認' },
  { value: 'confirmed', label: '確認済み' },
];

export default function DealerOrderListPage() {
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const { data, isLoading, refetch } = useOrders({
    status: statusFilter === 'all' ? undefined : statusFilter,
    limit: 50,
  });

  const updateStatus = useUpdateOrderStatus();

  const handleConfirm = async (orderId: string) => {
    try {
      setUpdatingOrderId(orderId);
      await updateStatus.mutateAsync({ orderId, status: 'confirmed' });
      refetch();
    } catch (error) {
      console.error('Failed to update status:', error);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const pendingCount = data?.orders.filter(o => o.status === 'pending').length || 0;

  return (
    <div className="p-4 lg:p-8 max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">発注一覧</h1>
          {pendingCount > 0 && (
            <p className="text-dealer-600 font-medium mt-1">
              {pendingCount}件の未確認があります
            </p>
          )}
        </div>
        <button
          onClick={() => refetch()}
          className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          title="更新"
        >
          <RefreshCw size={20} />
        </button>
      </div>

      {/* Demo notice */}
      {!isSupabaseConfigured && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-sm text-blue-800">
          デモモード：別タブで「美容室として」ログインして発注すると、ここに表示されます
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-2">
        {statusFilters.map((filter) => (
          <button
            key={filter.value}
            onClick={() => setStatusFilter(filter.value)}
            className={cn(
              'px-4 py-2 rounded-full text-sm font-medium transition-all',
              statusFilter === filter.value
                ? 'bg-dealer-500 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            )}
          >
            {filter.label}
            {filter.value === 'pending' && pendingCount > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 bg-white/20 rounded-full text-xs">
                {pendingCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Orders list */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="animate-spin text-dealer-500" size={32} />
          </div>
        ) : data && data.orders.length > 0 ? (
          data.orders.map((order) => (
            <div
              key={order.id}
              className={cn(
                'bg-white rounded-xl border p-4 transition-all',
                order.status === 'pending' 
                  ? 'border-yellow-300 bg-yellow-50/50 shadow-md' 
                  : 'border-gray-100'
              )}
            >
              <div className="flex items-start justify-between gap-4">
                {/* Order info */}
                <div className="flex items-start space-x-3 flex-1">
                  <div className={cn(
                    'w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0',
                    order.status === 'pending' ? 'bg-yellow-100' : 'bg-green-100'
                  )}>
                    {order.status === 'pending' ? (
                      <Bell className="text-yellow-600" size={20} />
                    ) : (
                      <CheckCircle className="text-green-600" size={20} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-gray-900">
                        {(order as any).salon?.name || '美容室'}
                      </p>
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full text-xs font-medium',
                          order.status === 'pending'
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-green-100 text-green-700'
                        )}
                      >
                        {order.status === 'pending' ? '未確認' : '確認済み'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      {format(new Date(order.ordered_at), 'M月d日 HH:mm', { locale: ja })}
                    </p>
                    {order.note && (
                      <div className="mt-2 p-2 bg-gray-100 rounded-lg">
                        <p className="text-sm text-gray-700">{order.note}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Action button */}
                {order.status === 'pending' && (
                  <button
                    onClick={() => handleConfirm(order.id)}
                    disabled={updatingOrderId === order.id}
                    className={cn(
                      'flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-all flex-shrink-0',
                      'bg-dealer-500 text-white hover:bg-dealer-600',
                      updatingOrderId === order.id && 'opacity-50 cursor-not-allowed'
                    )}
                  >
                    {updatingOrderId === order.id ? (
                      <Loader2 className="animate-spin" size={18} />
                    ) : (
                      <Check size={18} />
                    )}
                    <span>確認</span>
                  </button>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
            <Bell className="mx-auto text-gray-300" size={48} />
            <p className="mt-4 text-gray-500">発注がありません</p>
            {!isSupabaseConfigured && (
              <p className="text-sm text-gray-400 mt-2">
                別タブで美容室として発注してみてください
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
