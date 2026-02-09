// トップページ（デモ案内）
import { useNavigate } from 'react-router-dom';
import { Store, Truck, Camera, Calendar, MessageSquare } from 'lucide-react';
import { getSalons, getStaffs } from '@/utils/demoStorage';

export default function IndexPage() {
  const navigate = useNavigate();
  const salons = getSalons();
  const staffs = getStaffs();

  // サロンにスタッフ情報を付加
  const salonsWithStaff = salons.slice(0, 3).map(salon => ({
    ...salon,
    staff: staffs.find(s => s.id === salon.staff_id),
  }));

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* ヘッダー */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">発注システム</h1>
          <p className="mt-2 text-lg text-gray-600">トピー商事 専用</p>
          <p className="mt-1 text-sm text-gray-400">MVP デモ環境</p>
        </div>

        {/* 新機能アピール */}
        <div className="bg-gradient-to-r from-dealer-500 to-dealer-600 rounded-2xl p-4 text-white">
          <p className="font-bold text-lg mb-3">✨ 新機能</p>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <Camera size={16} />
              <span>写真添付で発注できる</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar size={16} />
              <span>次の発注タイミングを予測</span>
            </div>
            <div className="flex items-center gap-2">
              <MessageSquare size={16} />
              <span>店舗ごとにメモを残せる</span>
            </div>
          </div>
        </div>

        {/* デモ導線 */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
          <p className="text-center text-gray-600 mb-4">
            どちらとしてデモを体験しますか？
          </p>

          {/* トピー商事 */}
          <button
            onClick={() => navigate('/admin/login')}
            className="w-full flex items-center justify-center space-x-3 p-4 rounded-xl bg-gradient-to-r from-dealer-500 to-dealer-600 text-white font-medium hover:from-dealer-600 hover:to-dealer-700 transition-all shadow-lg shadow-dealer-500/30"
          >
            <Truck size={24} />
            <span>トピー商事（担当者ログイン）</span>
          </button>

          {/* 美容室 */}
          <div className="space-y-2">
            <p className="text-center text-sm text-gray-500">
              または、美容室として発注を体験
            </p>
            {salonsWithStaff.map((salon) => (
              <button
                key={salon.id}
                onClick={() => navigate(`/s/${salon.url_token}`)}
                className="w-full flex items-center justify-between p-3 rounded-xl border-2 border-gray-100 hover:border-salon-300 hover:bg-salon-50 transition-all text-left"
              >
                <div className="flex items-center space-x-3">
                  <Store className="text-salon-500" size={20} />
                  <span className="font-medium text-gray-700">{salon.name}</span>
                </div>
                <span className="text-xs text-gray-400">
                  担当：{salon.staff?.name}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* 使い方 */}
        <div className="bg-blue-50 rounded-xl p-4 text-sm text-blue-800">
          <p className="font-medium mb-2">デモの流れ</p>
          <ol className="list-decimal list-inside space-y-1 text-blue-700">
            <li>「トピー商事」で担当者を選んでログイン</li>
            <li>担当店舗を確認・URLをコピー</li>
            <li>美容室の発注画面で発注（写真も添付可能）</li>
            <li>発注完了後に「次の発注まで」を回答</li>
            <li>トピー商事の発注一覧で確認</li>
          </ol>
          <p className="mt-3 text-blue-600 text-xs">
            ※ 各担当者は自分の担当店舗・発注のみ閲覧できます
          </p>
        </div>
      </div>
    </div>
  );
}
