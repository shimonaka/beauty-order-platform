// トピー商事：発注一覧（自分の担当分のみ）
import { useState, useEffect } from 'react';
import { Bell, Check, CheckCircle, RefreshCw, Loader2, ChevronDown, ChevronUp, Calendar, X } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { ja } from 'date-fns/locale';
import { cn } from '@/utils/cn';
import {
  getMyOrdersWithDetails,
  getUpcomingPredictions,
  confirmOrder,
  type OrderWithDetails,
  type SalonWithStaff,
} from '@/utils/demoStorage';

export default function AdminOrderList() {
  const [orders, setOrders] = useState<OrderWithDetails[]>([]);
  const [predictions, setPredictions] = useState<SalonWithStaff[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'confirmed'>('all');
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [showConfirmed, setShowConfirmed] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const loadData = () => {
    setOrders(getMyOrdersWithDetails({
      status: statusFilter === 'all' ? undefined : statusFilter,
    }));
    setPredictions(getUpcomingPredictions());
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 3000);
    return () => clearInterval(interval);
  }, [statusFilter]);

  const handleConfirm = async (orderId: string) => {
    setConfirmingId(orderId);
    await new Promise(resolve => setTimeout(resolve, 300));
    confirmOrder(orderId);
    loadData();
    setConfirmingId(null);
  };

  const pendingOrders = orders.filter(o => o.status === 'pending');
  const confirmedOrders = orders.filter(o => o.status === 'confirmed');

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-4">
      {/* ヘッダー */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">発注一覧</h1>
          {pendingOrders.length > 0 && (
            <p className="text-dealer-600 font-medium">
              {pendingOrders.length}件の未確認があります
            </p>
          )}
        </div>
        <button
          onClick={loadData}
          className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <RefreshCw size={20} />
        </button>
      </div>

      {/* 予測リスト */}
      {predictions.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex items-center space-x-2 mb-3">
            <Calendar className="text-amber-600" size={18} />
            <h2 className="font-semibold text-amber-900">
              今週中に発注がありそう（{predictions.length}件）
            </h2>
          </div>
          <div className="space-y-2">
            {predictions.map((salon) => {
              const daysUntil = salon.predicted_next_date
                ? Math.ceil((new Date(salon.predicted_next_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                : null;
              
              return (
                <div
                  key={salon.id}
                  className="flex items-center justify-between bg-white rounded-lg p-3"
                >
                  <div>
                    <p className="font-medium text-gray-900">{salon.name}</p>
                    <p className="text-sm text-gray-500">
                      前回：{salon.last_order_date 
                        ? formatDistanceToNow(new Date(salon.last_order_date), { addSuffix: true, locale: ja })
                        : 'なし'}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={cn(
                      'px-2 py-1 rounded-full text-xs font-medium',
                      daysUntil !== null && daysUntil <= 1
                        ? 'bg-red-100 text-red-700'
                        : daysUntil !== null && daysUntil <= 3
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-gray-100 text-gray-700'
                    )}>
                      {daysUntil !== null && daysUntil <= 0 ? '今日〜明日' :
                       daysUntil === 1 ? '明日頃' :
                       daysUntil !== null ? `${daysUntil}日後頃` : '予測なし'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ステータスフィルター */}
      <div className="flex gap-2">
        {[
          { value: 'all', label: 'すべて' },
          { value: 'pending', label: '未確認' },
          { value: 'confirmed', label: '確認済み' },
        ].map((filter) => (
          <button
            key={filter.value}
            onClick={() => setStatusFilter(filter.value as any)}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium transition-all',
              statusFilter === filter.value
                ? 'bg-dealer-500 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            )}
          >
            {filter.label}
            {filter.value === 'pending' && pendingOrders.length > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 bg-white/20 rounded-full text-xs">
                {pendingOrders.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* 発注リスト */}
      <div className="space-y-4">
        {/* 未確認 */}
        {pendingOrders.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-yellow-700 flex items-center gap-2">
              <span className="w-2 h-2 bg-yellow-500 rounded-full" />
              未確認（{pendingOrders.length}件）
            </h2>
            {pendingOrders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                isConfirming={confirmingId === order.id}
                onConfirm={() => handleConfirm(order.id)}
                onImageClick={setSelectedImage}
              />
            ))}
          </div>
        )}

        {/* 確認済み */}
        {confirmedOrders.length > 0 && (
          <div className="space-y-3">
            <button
              onClick={() => setShowConfirmed(!showConfirmed)}
              className="text-sm font-semibold text-green-700 flex items-center gap-2 hover:text-green-800"
            >
              <span className="w-2 h-2 bg-green-500 rounded-full" />
              確認済み（{confirmedOrders.length}件）
              {showConfirmed ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            {showConfirmed && (
              <div className="space-y-3">
                {confirmedOrders.map((order) => (
                  <OrderCard 
                    key={order.id} 
                    order={order} 
                    onImageClick={setSelectedImage}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* 発注なし */}
        {orders.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
            <Bell className="mx-auto text-gray-300" size={48} />
            <p className="mt-4 text-gray-500">発注がありません</p>
            <p className="text-sm text-gray-400 mt-2">
              担当店舗からの発注を待っています
            </p>
          </div>
        )}
      </div>

      {/* 画像拡大モーダル */}
      {selectedImage && (
        <div 
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setSelectedImage(null)}
        >
          <button
            className="absolute top-4 right-4 text-white hover:text-gray-300"
            onClick={() => setSelectedImage(null)}
          >
            <X size={32} />
          </button>
          <img
            src={selectedImage}
            alt="拡大画像"
            className="max-w-full max-h-full object-contain rounded-lg"
          />
        </div>
      )}
    </div>
  );
}

// 発注カード
function OrderCard({
  order,
  isConfirming,
  onConfirm,
  onImageClick,
}: {
  order: OrderWithDetails;
  isConfirming?: boolean;
  onConfirm?: () => void;
  onImageClick?: (src: string) => void;
}) {
  const isPending = order.status === 'pending';
  const predictedDate = order.salon.predicted_next_date;

  return (
    <div
      className={cn(
        'bg-white rounded-xl border p-4 transition-all',
        isPending ? 'border-yellow-200 shadow-md' : 'border-gray-100'
      )}
    >
      <div className="flex items-start justify-between gap-4">
        {/* 発注情報 */}
        <div className="flex items-start space-x-3 flex-1">
          <div
            className={cn(
              'w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0',
              isPending ? 'bg-yellow-100' : 'bg-green-100'
            )}
          >
            {isPending ? (
              <Bell className="text-yellow-600" size={20} />
            ) : (
              <CheckCircle className="text-green-600" size={20} />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-semibold text-gray-900">{order.salon.name}</p>
              {predictedDate && (
                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                  次回予測：{format(new Date(predictedDate), 'M/d')}頃
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500 mt-1">
              {format(new Date(order.created_at), 'M月d日 HH:mm', { locale: ja })}
            </p>
            
            {/* 発注内容 */}
            {order.note && (
              <div className="mt-2 p-2 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-700 whitespace-pre-line">{order.note}</p>
              </div>
            )}
            
            {/* 添付画像 */}
            {order.images && order.images.length > 0 && (
              <div className="mt-2">
                <p className="text-xs text-gray-500 mb-1">📷 添付画像：</p>
                <div className="flex flex-wrap gap-2">
                  {order.images.map((img, index) => (
                    <button
                      key={index}
                      onClick={() => onImageClick?.(img)}
                      className="w-16 h-16 rounded-lg overflow-hidden hover:opacity-80 transition-opacity"
                    >
                      <img
                        src={img}
                        alt={`添付画像${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 確認ボタン */}
        {isPending && onConfirm && (
          <button
            onClick={onConfirm}
            disabled={isConfirming}
            className={cn(
              'flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-all flex-shrink-0',
              'bg-dealer-500 text-white hover:bg-dealer-600',
              isConfirming && 'opacity-50 cursor-not-allowed'
            )}
          >
            {isConfirming ? (
              <Loader2 className="animate-spin" size={18} />
            ) : (
              <Check size={18} />
            )}
            <span>確認</span>
          </button>
        )}
      </div>
    </div>
  );
}
