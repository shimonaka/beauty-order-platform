// トピー商事：店舗詳細
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Copy, Check, Calendar, Edit2, X, CheckCircle, Clock, RefreshCw } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { ja } from 'date-fns/locale';
import { cn } from '@/utils/cn';
import {
  getSalonById,
  getOrdersBySalon,
  updateSalonMemo,
  updateSalonName,
  regenerateUrlToken,
  type SalonWithStaff,
  type Order,
} from '@/utils/demoStorage';

export default function AdminSalonDetail() {
  const { salonId } = useParams<{ salonId: string }>();
  const navigate = useNavigate();
  const [salon, setSalon] = useState<SalonWithStaff | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [isEditingMemo, setIsEditingMemo] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [memoText, setMemoText] = useState('');
  const [nameText, setNameText] = useState('');

  const loadData = () => {
    if (!salonId) return;
    const salonData = getSalonById(salonId);
    if (salonData) {
      setSalon(salonData);
      setMemoText(salonData.memo || '');
      setNameText(salonData.name);
      setOrders(getOrdersBySalon(salonId));
    }
  };

  useEffect(() => {
    loadData();
  }, [salonId]);

  const handleCopyUrl = async () => {
    if (!salon) return;
    const url = `${window.location.origin}/s/${salon.url_token}`;
    await navigator.clipboard.writeText(url);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleSaveMemo = () => {
    if (!salonId) return;
    updateSalonMemo(salonId, memoText);
    setIsEditingMemo(false);
    loadData();
  };

  const handleSaveName = () => {
    if (!salonId || !nameText.trim()) return;
    updateSalonName(salonId, nameText.trim());
    setIsEditingName(false);
    loadData();
  };

  const handleRegenerateUrl = () => {
    if (!salonId) return;
    if (confirm('URLを再発行しますか？\n古いURLは使えなくなります。')) {
      regenerateUrlToken(salonId);
      loadData();
    }
  };

  if (!salon) {
    return (
      <div className="max-w-4xl mx-auto p-4">
        <button
          onClick={() => navigate('/admin/salons')}
          className="flex items-center space-x-2 text-gray-600 hover:text-gray-800"
        >
          <ArrowLeft size={20} />
          <span>店舗一覧に戻る</span>
        </button>
        <div className="mt-8 text-center text-gray-500">
          店舗が見つかりません
        </div>
      </div>
    );
  }

  const daysUntil = salon.predicted_next_date
    ? Math.ceil((new Date(salon.predicted_next_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      {/* ヘッダー */}
      <div>
        <button
          onClick={() => navigate('/admin/salons')}
          className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 mb-4"
        >
          <ArrowLeft size={20} />
          <span>店舗一覧に戻る</span>
        </button>
        
        {isEditingName ? (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={nameText}
              onChange={(e) => setNameText(e.target.value)}
              className="text-2xl font-bold text-gray-900 border-b-2 border-dealer-500 focus:outline-none"
              autoFocus
            />
            <button
              onClick={handleSaveName}
              className="p-1 text-dealer-600 hover:text-dealer-700"
            >
              <Check size={20} />
            </button>
            <button
              onClick={() => { setIsEditingName(false); setNameText(salon.name); }}
              className="p-1 text-gray-400 hover:text-gray-600"
            >
              <X size={20} />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-gray-900">{salon.name}</h1>
            <button
              onClick={() => setIsEditingName(true)}
              className="p-1 text-gray-400 hover:text-gray-600"
            >
              <Edit2 size={16} />
            </button>
          </div>
        )}
      </div>

      {/* 基本情報 */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-4">
        <h2 className="font-semibold text-gray-900 flex items-center gap-2">
          📋 基本情報
        </h2>
        
        <div className="space-y-3">
          {/* 次回予測 */}
          <div className="flex items-center justify-between py-2 border-b border-gray-50">
            <span className="text-gray-600">次回予測</span>
            {salon.predicted_next_date ? (
              <span className={cn(
                'px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1',
                daysUntil !== null && daysUntil <= 1
                  ? 'bg-red-100 text-red-700'
                  : daysUntil !== null && daysUntil <= 3
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-gray-100 text-gray-700'
              )}>
                <Calendar size={14} />
                {format(new Date(salon.predicted_next_date), 'M/d')}頃
                {daysUntil !== null && ` (あと${daysUntil}日)`}
              </span>
            ) : (
              <span className="text-gray-400">ー（データ不足）</span>
            )}
          </div>

          {/* 発注URL */}
          <div className="flex items-center justify-between py-2">
            <span className="text-gray-600">発注URL</span>
            <div className="flex items-center gap-2">
              <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                /s/{salon.url_token}
              </code>
              <button
                onClick={handleCopyUrl}
                className={cn(
                  'flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm font-medium transition-all',
                  copiedUrl
                    ? 'bg-green-100 text-green-700'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                )}
              >
                {copiedUrl ? <Check size={14} /> : <Copy size={14} />}
                {copiedUrl ? 'コピー済み' : 'コピー'}
              </button>
              <button
                onClick={handleRegenerateUrl}
                className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
                title="URLを再発行"
              >
                <RefreshCw size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 頻出ワード（Phase 1.5） */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-4">
        <h2 className="font-semibold text-gray-900 flex items-center gap-2">
          📊 よく発注される商品
          <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded">Phase 1.5</span>
        </h2>
        <div className="text-center py-6 text-gray-400">
          <p>データ収集中...</p>
          <p className="text-sm mt-1">1ヶ月後に表示されます</p>
        </div>
      </div>

      {/* メモ */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">📝 メモ</h2>
          {!isEditingMemo && (
            <button
              onClick={() => setIsEditingMemo(true)}
              className="text-sm text-dealer-600 hover:text-dealer-700"
            >
              編集
            </button>
          )}
        </div>
        
        {isEditingMemo ? (
          <div className="space-y-2">
            <textarea
              value={memoText}
              onChange={(e) => setMemoText(e.target.value)}
              placeholder="配送希望、担当者情報など"
              className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-dealer-500 resize-none"
              rows={5}
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => { setIsEditingMemo(false); setMemoText(salon.memo || ''); }}
                className="px-3 py-1.5 text-gray-600 hover:text-gray-800"
              >
                キャンセル
              </button>
              <button
                onClick={handleSaveMemo}
                className="px-3 py-1.5 bg-dealer-500 text-white rounded-lg hover:bg-dealer-600"
              >
                保存
              </button>
            </div>
          </div>
        ) : salon.memo ? (
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-sm text-gray-700 whitespace-pre-line">{salon.memo}</p>
          </div>
        ) : (
          <p className="text-gray-400 text-sm">メモはありません</p>
        )}
      </div>

      {/* 発注履歴 */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-4">
        <h2 className="font-semibold text-gray-900">📜 発注履歴</h2>
        
        {orders.length > 0 ? (
          <div className="space-y-3">
            {orders.map((order, index) => {
              // 次の発注までの日数を計算
              const nextOrder = orders[index - 1];
              const daysToNext = nextOrder
                ? Math.floor((new Date(nextOrder.created_at).getTime() - new Date(order.created_at).getTime()) / (1000 * 60 * 60 * 24))
                : null;

              return (
                <div
                  key={order.id}
                  className="flex items-start space-x-3 p-3 rounded-lg bg-gray-50"
                >
                  <div
                    className={cn(
                      'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5',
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
                    <div className="flex items-center gap-2">
                      <p className="text-sm text-gray-600">
                        {format(new Date(order.created_at), 'M/d HH:mm', { locale: ja })}
                      </p>
                      <span className={cn(
                        'text-xs px-1.5 py-0.5 rounded',
                        order.status === 'confirmed'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-yellow-100 text-yellow-700'
                      )}>
                        {order.status === 'confirmed' ? '確認済み' : '未確認'}
                      </span>
                      {daysToNext !== null && (
                        <span className="text-xs text-gray-400">
                          →{daysToNext}日後
                        </span>
                      )}
                    </div>
                    {order.note && (
                      <p className="text-sm text-gray-800 mt-1 line-clamp-2">{order.note}</p>
                    )}
                    {order.images && order.images.length > 0 && (
                      <p className="text-xs text-gray-500 mt-1">📷 {order.images.length}枚</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-center py-6 text-gray-400">発注履歴がありません</p>
        )}
      </div>
    </div>
  );
}
