import { useNavigate } from 'react-router-dom';
import { Store, Truck } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

export default function LoginPage() {
  const { devLogin } = useAuth();
  const navigate = useNavigate();

  // デモモードでログイン
  const handleDemoLogin = (role: 'salon' | 'dealer') => {
    devLogin(role);
    navigate(role === 'salon' ? '/salon' : '/dealer');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">発注システム</h1>
          <p className="mt-2 text-lg text-gray-600">トピー商事 専用</p>
        </div>

        {/* Demo description */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 text-center">
          <p className="text-gray-600 mb-6">
            デモ環境です。<br />
            美容室またはトピー商事としてお試しください。
          </p>

          {/* Demo buttons */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => handleDemoLogin('salon')}
              className="w-full flex items-center justify-center space-x-3 p-4 rounded-xl bg-gradient-to-r from-salon-500 to-salon-600 text-white font-medium hover:from-salon-600 hover:to-salon-700 transition-all shadow-lg shadow-salon-500/30"
            >
              <Store size={24} />
              <span>美容室としてログイン</span>
            </button>
            <button
              type="button"
              onClick={() => handleDemoLogin('dealer')}
              className="w-full flex items-center justify-center space-x-3 p-4 rounded-xl bg-gradient-to-r from-dealer-500 to-dealer-600 text-white font-medium hover:from-dealer-600 hover:to-dealer-700 transition-all shadow-lg shadow-dealer-500/30"
            >
              <Truck size={24} />
              <span>トピー商事としてログイン</span>
            </button>
          </div>
        </div>

        {/* How to use */}
        <div className="bg-blue-50 rounded-xl p-4 text-sm text-blue-800">
          <p className="font-medium mb-2">デモの使い方</p>
          <ol className="list-decimal list-inside space-y-1 text-blue-700">
            <li>「美容室としてログイン」→ 発注ボタンを押す</li>
            <li>別タブで「トピー商事としてログイン」</li>
            <li>発注が届いているのを確認 → 「確認」ボタン</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
