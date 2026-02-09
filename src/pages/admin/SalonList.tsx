// トピー商事：担当店舗管理（自分の担当分のみ）
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Copy, Check, Store, ChevronRight, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/utils/cn';
import {
  getMySalonsWithDetails,
  createSalon,
  type SalonWithStaff,
} from '@/utils/demoStorage';

export default function AdminSalonList() {
  const navigate = useNavigate();
  const [salons, setSalons] = useState<SalonWithStaff[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadData = () => {
    setSalons(getMySalonsWithDetails());
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCopyUrl = async (salon: SalonWithStaff, e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/s/${salon.url_token}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(salon.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleAdd = (name: string) => {
    createSalon(name);
    loadData();
    setShowAddModal(false);
  };

  const handleSalonClick = (salonId: string) => {
    navigate(`/admin/salons/${salonId}`);
  };

  // 予測日でソート（近い順）
  const sortedSalons = [...salons].sort((a, b) => {
    if (!a.predicted_next_date && !b.predicted_next_date) return 0;
    if (!a.predicted_next_date) return 1;
    if (!b.predicted_next_date) return -1;
    return new Date(a.predicted_next_date).getTime() - new Date(b.predicted_next_date).getTime();
  });

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-4">
      {/* ヘッダー */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">担当店舗</h1>
          <p className="text-gray-500">{salons.length}件</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-dealer-500 text-white rounded-lg hover:bg-dealer-600 transition-colors"
        >
          <Plus size={20} />
          <span>店舗を追加</span>
        </button>
      </div>

      {/* 店舗リスト */}
      <div className="space-y-3">
        {sortedSalons.length > 0 ? (
          sortedSalons.map((salon) => {
            const daysUntil = salon.predicted_next_date
              ? Math.ceil((new Date(salon.predicted_next_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
              : null;
            
            return (
              <button
                key={salon.id}
                onClick={() => handleSalonClick(salon.id)}
                className="w-full bg-white rounded-xl border border-gray-100 p-4 hover:border-dealer-200 hover:shadow-sm transition-all text-left"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                      <Store className="text-gray-500" size={20} />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{salon.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {salon.predicted_next_date ? (
                          <span className={cn(
                            'text-xs px-2 py-0.5 rounded-full flex items-center gap-1',
                            daysUntil !== null && daysUntil <= 1
                              ? 'bg-red-100 text-red-700'
                              : daysUntil !== null && daysUntil <= 3
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-gray-100 text-gray-600'
                          )}>
                            <Calendar size={12} />
                            {daysUntil !== null && daysUntil <= 0 ? '今日〜明日' :
                             daysUntil === 1 ? '明日頃' :
                             `${format(new Date(salon.predicted_next_date), 'M/d')}頃`}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">
                            次回予測：ー（データ不足）
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={(e) => handleCopyUrl(salon, e)}
                      className={cn(
                        'flex items-center space-x-1 px-3 py-1.5 rounded-lg text-sm font-medium transition-all',
                        copiedId === salon.id
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      )}
                    >
                      {copiedId === salon.id ? (
                        <>
                          <Check size={14} />
                          <span>コピー済み</span>
                        </>
                      ) : (
                        <>
                          <Copy size={14} />
                          <span>URL</span>
                        </>
                      )}
                    </button>
                    <ChevronRight className="text-gray-400" size={20} />
                  </div>
                </div>
              </button>
            );
          })
        ) : (
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
            <Store className="mx-auto text-gray-300" size={48} />
            <p className="mt-4 text-gray-500">担当店舗がありません</p>
            <p className="text-sm text-gray-400 mt-2">
              「店舗を追加」から登録してください
            </p>
          </div>
        )}
      </div>

      {/* 使い方 */}
      <div className="bg-blue-50 rounded-xl p-4 text-sm text-blue-800">
        <p className="font-medium mb-2">使い方</p>
        <ol className="list-decimal list-inside space-y-1 text-blue-700">
          <li>「店舗を追加」で店舗名を登録</li>
          <li>「URL」ボタンで専用URLをコピー</li>
          <li>そのURLを美容室にLINE等で送る</li>
        </ol>
      </div>

      {/* 店舗追加モーダル */}
      {showAddModal && (
        <AddSalonModal
          onSubmit={handleAdd}
          onClose={() => setShowAddModal(false)}
        />
      )}
    </div>
  );
}

// 店舗追加モーダル
function AddSalonModal({
  onSubmit,
  onClose,
}: {
  onSubmit: (name: string) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSubmit(name.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">店舗を追加</h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              店舗名 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Hair Salon MIYABI"
              className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-dealer-500"
              autoFocus
              required
            />
          </div>
          <div className="flex justify-end space-x-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800"
            >
              キャンセル
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-dealer-500 text-white rounded-lg hover:bg-dealer-600"
            >
              追加する
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
