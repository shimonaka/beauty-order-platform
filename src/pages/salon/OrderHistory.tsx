import { useState } from 'react';
import { useOrders } from '@/hooks/useOrders';
import { cn } from '@/utils/cn';
import { format } from 'date-fns';
import { ja } from 'date-fns/locale';
import { Loader2, Package, ChevronDown, ChevronUp } from 'lucide-react';
import type { OrderStatus } from '@/types';

const statusFilters: { value: OrderStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'すべて' },
  { value: 'pending', label: '未確認' },
  { value: 'confirmed', label: '確認済み' },
  { value: 'processing', label: '準備中' },
  { value: 'shipped', label: '発送済み' },
  { value: 'delivered', label: '完了' },
];

export default function SalonOrderHistoryPage() {
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [page, setPage] = useState(1);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  const { data, isLoading } = useOrders({
    status: statusFilter === 'all' ? undefined : statusFilter,
    page,
    limit: 10,
  });

  return (
    <div className="p-4 lg:p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">発注履歴</h1>
        <p className="text-gray-600 mt-1">過去の発注を確認できます</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {statusFilters.map((filter) => (
          <button
            key={filter.value}
            onClick={() => {
              setStatusFilter(filter.value);
              setPage(1);
            }}
            className={cn(
              'px-4 py-2 rounded-full text-sm font-medium transition-all',
              statusFilter === filter.value
                ? 'bg-salon-500 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* Orders list */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="animate-spin text-salon-500" size={32} />
          </div>
        ) : data && data.orders.length > 0 ? (
          <>
            {data.orders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"
              >
                {/* Order header */}
                <button
                  onClick={() =>
                    setExpandedOrder(expandedOrder === order.id ? null : order.id)
                  }
                  className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center">
                      <Package className="text-gray-500" size={24} />
                    </div>
                    <div className="text-left">
                      <p className="font-medium text-gray-900">
                        {(order as any).dealer?.company_name || 'ディーラー'}
                      </p>
                      <p className="text-sm text-gray-500">
                        {format(new Date(order.ordered_at), 'yyyy年M月d日 HH:mm', {
                          locale: ja,
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span
                      className={cn(
                        'px-3 py-1 rounded-full text-xs font-medium',
                        `status-${order.status}`
                      )}
                    >
                      {getStatusLabel(order.status)}
                    </span>
                    {expandedOrder === order.id ? (
                      <ChevronUp className="text-gray-400" size={20} />
                    ) : (
                      <ChevronDown className="text-gray-400" size={20} />
                    )}
                  </div>
                </button>

                {/* Order details */}
                {expandedOrder === order.id && (
                  <div className="px-4 pb-4 border-t border-gray-100">
                    <div className="pt-4 space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">注文番号</span>
                        <span className="text-gray-900 font-mono">
                          {order.order_number}
                        </span>
                      </div>
                      {order.note && (
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">メモ</span>
                          <span className="text-gray-900">{order.note}</span>
                        </div>
                      )}
                      {order.confirmed_at && (
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">確認日時</span>
                          <span className="text-gray-900">
                            {format(
                              new Date(order.confirmed_at),
                              'yyyy/M/d HH:mm',
                              { locale: ja }
                            )}
                          </span>
                        </div>
                      )}
                      {order.shipped_at && (
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">発送日時</span>
                          <span className="text-gray-900">
                            {format(
                              new Date(order.shipped_at),
                              'yyyy/M/d HH:mm',
                              { locale: ja }
                            )}
                          </span>
                        </div>
                      )}
                      {order.delivered_at && (
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">完了日時</span>
                          <span className="text-gray-900">
                            {format(
                              new Date(order.delivered_at),
                              'yyyy/M/d HH:mm',
                              { locale: ja }
                            )}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Status timeline */}
                    <div className="mt-6">
                      <p className="text-sm font-medium text-gray-700 mb-3">
                        ステータス
                      </p>
                      <div className="flex items-center space-x-2">
                        {['pending', 'confirmed', 'shipped', 'delivered'].map(
                          (status, index) => (
                            <div key={status} className="flex items-center">
                              <div
                                className={cn(
                                  'w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium',
                                  isStatusReached(order.status, status)
                                    ? 'bg-salon-500 text-white'
                                    : 'bg-gray-100 text-gray-400'
                                )}
                              >
                                {index + 1}
                              </div>
                              {index < 3 && (
                                <div
                                  className={cn(
                                    'w-8 h-1',
                                    isStatusReached(order.status, status) &&
                                      status !== order.status
                                      ? 'bg-salon-500'
                                      : 'bg-gray-200'
                                  )}
                                />
                              )}
                            </div>
                          )
                        )}
                      </div>
                      <div className="flex justify-between mt-2">
                        <span className="text-xs text-gray-500">発注</span>
                        <span className="text-xs text-gray-500">確認</span>
                        <span className="text-xs text-gray-500">発送</span>
                        <span className="text-xs text-gray-500">完了</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {/* Pagination */}
            {data.total > 10 && (
              <div className="flex items-center justify-center space-x-4 pt-4">
                <button
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                  className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 transition-colors"
                >
                  前へ
                </button>
                <span className="text-sm text-gray-600">
                  {page} / {Math.ceil(data.total / 10)}
                </span>
                <button
                  onClick={() => setPage(page + 1)}
                  disabled={page >= Math.ceil(data.total / 10)}
                  className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 transition-colors"
                >
                  次へ
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
            <Package className="mx-auto text-gray-300" size={48} />
            <p className="mt-4 text-gray-500">発注履歴がありません</p>
          </div>
        )}
      </div>
    </div>
  );
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: '未確認',
    confirmed: '確認済み',
    processing: '準備中',
    shipped: '発送済み',
    delivered: '完了',
    cancelled: 'キャンセル',
  };
  return labels[status] || status;
}

function isStatusReached(currentStatus: string, targetStatus: string): boolean {
  const statusOrder = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
  const currentIndex = statusOrder.indexOf(currentStatus);
  const targetIndex = statusOrder.indexOf(targetStatus);
  return currentIndex >= targetIndex;
}
