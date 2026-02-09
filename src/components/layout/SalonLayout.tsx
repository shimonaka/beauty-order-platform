import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Home, History, LogOut } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/utils/cn';

export default function SalonLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-200 px-4 py-3">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-br from-salon-400 to-salon-600 rounded-lg" />
            <span className="font-bold text-lg text-gray-900">発注アプリ</span>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            title="ログアウト"
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="pt-[57px] min-h-screen">
        <Outlet />
      </main>

      {/* Bottom navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200">
        <div className="max-w-lg mx-auto flex">
          <NavLink
            to="/salon"
            end
            className={({ isActive }) =>
              cn(
                'flex-1 flex flex-col items-center py-3 text-xs font-medium transition-colors',
                isActive
                  ? 'text-salon-600'
                  : 'text-gray-500 hover:text-gray-700'
              )
            }
          >
            <Home size={24} />
            <span className="mt-1">発注</span>
          </NavLink>
          <NavLink
            to="/salon/history"
            className={({ isActive }) =>
              cn(
                'flex-1 flex flex-col items-center py-3 text-xs font-medium transition-colors',
                isActive
                  ? 'text-salon-600'
                  : 'text-gray-500 hover:text-gray-700'
              )
            }
          >
            <History size={24} />
            <span className="mt-1">履歴</span>
          </NavLink>
        </div>
      </nav>
    </div>
  );
}
