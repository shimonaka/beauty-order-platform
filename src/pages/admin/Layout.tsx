// トピー商事 管理画面レイアウト
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { ClipboardList, Store, LogOut } from 'lucide-react';
import { cn } from '@/utils/cn';
import { getCurrentStaff, logoutStaff, getMyStats, type Staff } from '@/utils/demoStorage';
import { useState, useEffect } from 'react';

export default function AdminLayout() {
  const navigate = useNavigate();
  const [currentStaff, setCurrentStaff] = useState<Staff | null>(null);
  const [pendingCount, setPendingCount] = useState(0);

  // 担当者情報と未確認件数を定期的に更新
  useEffect(() => {
    const updateData = () => {
      const staff = getCurrentStaff();
      if (!staff) {
        // ログインしていなければログイン画面へ
        navigate('/admin/login');
        return;
      }
      setCurrentStaff(staff);
      
      const stats = getMyStats();
      setPendingCount(stats.pendingOrders);
    };
    
    updateData();
    const interval = setInterval(updateData, 2000);
    return () => clearInterval(interval);
  }, [navigate]);

  const handleLogout = () => {
    logoutStaff();
    navigate('/admin/login');
  };

  if (!currentStaff) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ヘッダー */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-dealer-400 to-dealer-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">T</span>
            </div>
            <div>
              <span className="font-bold text-gray-900">トピー商事</span>
              <span className="text-sm text-gray-500 ml-2">{currentStaff.name}</span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center space-x-1 px-3 py-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors text-sm"
          >
            <LogOut size={16} />
            <span>ログアウト</span>
          </button>
        </div>
      </header>

      {/* メインコンテンツ */}
      <main className="pt-[57px] pb-20 min-h-screen">
        <Outlet />
      </main>

      {/* ボトムナビゲーション */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200">
        <div className="max-w-4xl mx-auto flex">
          <NavLink
            to="/admin/orders"
            className={({ isActive }) =>
              cn(
                'flex-1 flex flex-col items-center py-3 text-xs font-medium transition-colors relative',
                isActive
                  ? 'text-dealer-600'
                  : 'text-gray-500 hover:text-gray-700'
              )
            }
          >
            <div className="relative">
              <ClipboardList size={24} />
              {pendingCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {pendingCount > 9 ? '9+' : pendingCount}
                </span>
              )}
            </div>
            <span className="mt-1">発注一覧</span>
          </NavLink>
          <NavLink
            to="/admin/salons"
            className={({ isActive }) =>
              cn(
                'flex-1 flex flex-col items-center py-3 text-xs font-medium transition-colors',
                isActive
                  ? 'text-dealer-600'
                  : 'text-gray-500 hover:text-gray-700'
              )
            }
          >
            <Store size={24} />
            <span className="mt-1">担当店舗</span>
          </NavLink>
        </div>
      </nav>
    </div>
  );
}
