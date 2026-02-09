import { useState } from 'react';
import { ShoppingBag, CheckCircle, Clock, ChevronRight, Loader2, Send } from 'lucide-react';
import { useOrders, useCreateOrder } from '@/hooks/useOrders';
import { cn } from '@/utils/cn';
import { formatDistanceToNow } from 'date-fns';
import { ja } from 'date-fns/locale';
import { TOPY_DEALER } from '@/utils/demoStorage';

export default function SalonHomePage() {
  const { data: ordersData, isLoading: ordersLoading, refetch: refetchOrders } = useOrders({ limit: 5 });
  const createOrder = useCreateOrder();
  
  const [note, setNote] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [lastOrder, setLastOrder] = useState<any>(null);

  const handleOrder = async () => {
    try {
      const order = await createOrder.mutateAsync({
        dealer_id: TOPY_DEALER.id, // トピー商事固定
        note: note || undefined,
      });
      setLastOrder(order);
      setShowSuccess(true);
      setNote('');
      refetchOrders();
      
      // 3秒後に成功メッセージを自動で閉じる
      setTimeout(() => setShowSuccess(false), 5000);
    } catch (error) {
      console.error('Order failed:', error);
    }
  };

  return (
    <div className="p-4 lg:p-8 max-w-lg mx-auto space-y-6">
      {/* Header */}
      <div className="text-center pt-4">
        <h1 className="text-2xl font-bold text-gray-900">発注する</h1>
        <p className="text-gray-500 mt-1">トピー商事</p>
      </div>

      {/* Success message */}
      {showSuccess && (
        <div className="bg-green-50 border-2 border-green-200 rounded-2xl p-6 animate-fade-in">
          <div className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="text-green-600" size={32} />
            </div>
            <p className="font-bold text-xl text-green-800 mt-4">発注しました！</p>
            <p className="text-green-600 mt-2">
              トピー商事に通知が届きました
            </p>
            {lastOrder?.note && (
              <p className="text-sm text-gray-600 mt-3 p-2 bg-white rounded-lg">
                メモ: {lastOrder.note}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Order form */}
      {!showSuccess && (
        <div className="space-y-4">
          {/* Note input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              メモ（任意）
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="カラー剤お願いします、いつもの、など"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-salon-500 focus:border-transparent resize-none text-lg"
              rows={3}
            />
          </div>

          {/* Order button */}
          <button
            onClick={handleOrder}
            disabled={createOrder.isPending}
            className={cn(
              'w-full flex items-center justify-center space-x-3 px-6 py-6 rounded-2xl',
              'bg-gradient-to-r from-salon-500 to-salon-600 text-white font-bold text-xl',
              'hover:from-salon-600 hover:to-salon-700 transition-all',
              'focus:outline-none focus:ring-4 focus:ring-salon-500/50',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'shadow-xl shadow-salon-500/30',
              'transform active:scale-[0.98]'
            )}
          >
            {createOrder.isPending ? (
              <>
                <Loader2 className="animate-spin" size={28} />
                <span>送信中...</span>
              </>
            ) : (
              <>
                <Send size={28} />
                <span>発注する</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Recent orders */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900">最近の発注</h2>
          <a
            href="/salon/history"
            className="text-sm text-salon-600 hover:text-salon-700 flex items-center"
          >
            すべて見る
            <ChevronRight size={16} />
          </a>
        </div>

        {ordersLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="animate-spin text-salon-500" size={24} />
          </div>
        ) : ordersData && ordersData.orders.length > 0 ? (
          <div className="space-y-2">
            {ordersData.orders.map((order) => (
              <div
                key={order.id}
                className="flex items-center justify-between p-3 rounded-xl bg-gray-50"
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={cn(
                      'w-8 h-8 rounded-full flex items-center justify-center',
                      order.status === 'confirmed' ? 'bg-green-100' : 'bg-yellow-100'
                    )}
                  >
                    {order.status === 'confirmed' ? (
                      <CheckCircle className="text-green-600" size={16} />
                    ) : (
                      <Clock className="text-yellow-600" size={16} />
                    )}
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">
                      {formatDistanceToNow(new Date(order.ordered_at), {
                        addSuffix: true,
                        locale: ja,
                      })}
                    </p>
                    {order.note && (
                      <p className="text-xs text-gray-400 truncate max-w-[150px]">
                        {order.note}
                      </p>
                    )}
                  </div>
                </div>
                <span
                  className={cn(
                    'px-2 py-1 rounded-full text-xs font-medium',
                    order.status === 'confirmed'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-yellow-100 text-yellow-700'
                  )}
                >
                  {order.status === 'confirmed' ? '確認済み' : '未確認'}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-6 text-gray-400">
            <ShoppingBag className="mx-auto mb-2" size={32} />
            <p className="text-sm">発注履歴がありません</p>
          </div>
        )}
      </div>
    </div>
  );
}
