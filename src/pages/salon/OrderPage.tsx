// 美容室の発注画面（認証不要・専用URL）
import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Send, CheckCircle, Clock, Loader2, Camera, X, AlertCircle, Home } from 'lucide-react';
import { format } from 'date-fns';
import { ja } from 'date-fns/locale';
import { cn } from '@/utils/cn';
import {
  getSalonByToken,
  getOrdersBySalon,
  createOrder,
  setOrderExpectedDays,
  type SalonWithStaff,
  type Order,
} from '@/utils/demoStorage';

type ViewState = 'order' | 'complete';

const EXPECTED_DAYS_OPTIONS = [
  { value: 7, label: '1週間' },
  { value: 14, label: '2週間' },
  { value: 21, label: '3週間' },
  { value: 30, label: '1ヶ月' },
  { value: 45, label: 'それ以上' },
  { value: null, label: 'わからない' },
];

export default function SalonOrderPage() {
  const { token } = useParams<{ token: string }>();
  const [salon, setSalon] = useState<SalonWithStaff | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [note, setNote] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [viewState, setViewState] = useState<ViewState>('order');
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 店舗データ読み込み
  useEffect(() => {
    if (!token) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    const salonData = getSalonByToken(token);
    if (!salonData) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    setSalon(salonData);
    setOrders(getOrdersBySalon(salonData.id));
    setIsLoading(false);
  }, [token]);

  // 写真追加
  const handleAddImage = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      if (images.length >= 5) return; // 最大5枚
      
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setImages(prev => [...prev, base64].slice(0, 5));
      };
      reader.readAsDataURL(file);
    });
    
    // inputをリセット
    e.target.value = '';
  };

  const handleRemoveImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  // 発注処理
  const handleOrder = async () => {
    if (!salon) return;

    setIsSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const order = createOrder(salon.id, note, images);
    setLastOrderId(order.id);
    setNote('');
    setImages([]);
    setViewState('complete');
    setIsSubmitting(false);
  };

  // 次回タイミング選択
  const handleSelectExpectedDays = (days: number | null) => {
    if (lastOrderId) {
      setOrderExpectedDays(lastOrderId, days);
    }
    
    // サロンデータを再読み込み
    if (token) {
      const salonData = getSalonByToken(token);
      if (salonData) {
        setSalon(salonData);
        setOrders(getOrdersBySalon(salonData.id));
      }
    }
    
    setViewState('order');
    setLastOrderId(null);
  };

  // ローディング
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="animate-spin text-salon-500" size={32} />
      </div>
    );
  }

  // 店舗が見つからない
  if (notFound || !salon) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-6xl mb-4">🔍</p>
          <h1 className="text-xl font-bold text-gray-900 mb-2">ページが見つかりません</h1>
          <p className="text-gray-600">URLが正しいか確認してください</p>
        </div>
      </div>
    );
  }

  // 発注完了画面
  if (viewState === 'complete') {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-md mx-auto p-4 pt-8 space-y-6">
          {/* 完了メッセージ */}
          <div className="text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="text-green-600" size={40} />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mt-4">発注が完了しました！</h1>
            <p className="text-gray-600 mt-2">
              トピー商事 {salon.staff.name}様に発注を送信しました
            </p>
          </div>

          {/* 次回タイミング質問 */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-start space-x-3 mb-4">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-blue-600">💡</span>
              </div>
              <div>
                <p className="font-semibold text-gray-900">一つだけ教えてください</p>
                <p className="text-sm text-gray-600 mt-1">
                  次の発注まで、だいたいどれくらいですか？<br />
                  （ざっくりで大丈夫です）
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {EXPECTED_DAYS_OPTIONS.map((option) => (
                <button
                  key={option.label}
                  onClick={() => handleSelectExpectedDays(option.value)}
                  className="px-3 py-3 rounded-xl border-2 border-gray-100 hover:border-salon-300 hover:bg-salon-50 transition-all text-sm font-medium text-gray-700"
                >
                  {option.label}
                </button>
              ))}
            </div>

            <p className="text-xs text-gray-400 mt-4 text-center">
              ※次回の発注時期をお知らせするために使います
            </p>
          </div>

          {/* スキップ */}
          <button
            onClick={() => handleSelectExpectedDays(null)}
            className="w-full flex items-center justify-center space-x-2 py-3 text-gray-500 hover:text-gray-700"
          >
            <Home size={18} />
            <span>ホームに戻る</span>
          </button>
        </div>
      </div>
    );
  }

  // 発注画面
  return (
    <div className="min-h-screen bg-gray-50">
      {/* ヘッダー */}
      <header className="bg-white border-b border-gray-200 px-4 py-4">
        <div className="max-w-md mx-auto">
          <p className="text-sm text-gray-500">発注画面</p>
          <h1 className="text-xl font-bold text-gray-900">{salon.name} 様</h1>
        </div>
      </header>

      <main className="max-w-md mx-auto p-4 space-y-4">
        {/* リマインド表示 */}
        {salon.days_since_last_order !== null && salon.predicted_next_date && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <div className="flex items-start space-x-3">
              <AlertCircle className="text-blue-600 flex-shrink-0 mt-0.5" size={20} />
              <div>
                <p className="text-blue-900 font-medium">
                  前回の発注から{salon.days_since_last_order}日経ちました
                </p>
                <p className="text-blue-700 text-sm mt-0.5">
                  そろそろ発注のタイミングです
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 発注フォーム */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 space-y-4">
          {/* テキスト入力 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              発注内容（任意）
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="イルミナ オーシャン 8 × 3本&#10;オキシ 6% 2L × 1本&#10;いつものシャンプー1ケース"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-salon-500 focus:border-transparent resize-none"
              rows={4}
            />
          </div>

          {/* 写真添付 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              📷 写真を追加（任意）
            </label>
            <div className="flex flex-wrap gap-2">
              {/* 追加ボタン */}
              {images.length < 5 && (
                <button
                  onClick={handleAddImage}
                  className="w-20 h-20 rounded-xl border-2 border-dashed border-gray-300 hover:border-salon-400 hover:bg-salon-50 transition-all flex flex-col items-center justify-center text-gray-400 hover:text-salon-500"
                >
                  <Camera size={24} />
                  <span className="text-xs mt-1">追加</span>
                </button>
              )}
              
              {/* 画像プレビュー */}
              {images.map((img, index) => (
                <div key={index} className="relative w-20 h-20">
                  <img
                    src={img}
                    alt={`添付画像${index + 1}`}
                    className="w-full h-full object-cover rounded-xl"
                  />
                  <button
                    onClick={() => handleRemoveImage(index)}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-md"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-2">
              ※商品の写真を撮って送れます（最大5枚）
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* 発注先表示 */}
          <div className="text-center text-sm text-gray-500 pt-2 border-t border-gray-100">
            発注先：トピー商事 {salon.staff.name}様
          </div>

          {/* 発注ボタン */}
          <button
            onClick={handleOrder}
            disabled={isSubmitting}
            className={cn(
              'w-full flex items-center justify-center space-x-3 px-6 py-5 rounded-2xl',
              'bg-gradient-to-r from-salon-500 to-salon-600 text-white font-bold text-xl',
              'hover:from-salon-600 hover:to-salon-700 transition-all',
              'focus:outline-none focus:ring-4 focus:ring-salon-500/50',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'shadow-xl shadow-salon-500/30',
              'transform active:scale-[0.98]'
            )}
          >
            {isSubmitting ? (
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

        {/* 発注履歴 */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
          <h2 className="font-semibold text-gray-900 mb-4">最近の発注</h2>

          {orders.length > 0 ? (
            <div className="space-y-3">
              {orders.slice(0, 10).map((order) => (
                <div
                  key={order.id}
                  className="flex items-start justify-between p-3 rounded-xl bg-gray-50"
                >
                  <div className="flex items-start space-x-3 flex-1">
                    <div
                      className={cn(
                        'w-8 h-8 rounded-full flex items-center justify-center mt-0.5 flex-shrink-0',
                        order.status === 'confirmed' ? 'bg-green-100' : 'bg-yellow-100'
                      )}
                    >
                      {order.status === 'confirmed' ? (
                        <CheckCircle className="text-green-600" size={16} />
                      ) : (
                        <Clock className="text-yellow-600" size={16} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-600">
                        {format(new Date(order.created_at), 'M/d HH:mm', { locale: ja })}
                      </p>
                      {order.note && (
                        <p className="text-sm text-gray-800 mt-0.5 line-clamp-2">
                          {order.note}
                        </p>
                      )}
                      {order.images && order.images.length > 0 && (
                        <p className="text-xs text-gray-500 mt-1">📷 {order.images.length}枚</p>
                      )}
                    </div>
                  </div>
                  <span
                    className={cn(
                      'px-2 py-1 rounded-full text-xs font-medium flex-shrink-0 ml-2',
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
              <p className="text-sm">まだ発注履歴がありません</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
