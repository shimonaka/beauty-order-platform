import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';

// トップページ
import IndexPage from '@/pages/Index';

// 美容室（認証不要）
import SalonOrderPage from '@/pages/salon/OrderPage';

// トピー商事（管理画面）
import AdminLogin from '@/pages/admin/Login';
import AdminLayout from '@/pages/admin/Layout';
import AdminOrderList from '@/pages/admin/OrderList';
import AdminSalonList from '@/pages/admin/SalonList';
import AdminSalonDetail from '@/pages/admin/SalonDetail';

export default function App() {
  return (
    <>
      <Routes>
        {/* トップページ（デモ案内） */}
        <Route path="/" element={<IndexPage />} />

        {/* 美容室の発注画面（認証不要・専用URL） */}
        <Route path="/s/:token" element={<SalonOrderPage />} />

        {/* トピー商事：ログイン */}
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* トピー商事：管理画面 */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/orders" replace />} />
          <Route path="orders" element={<AdminOrderList />} />
          <Route path="salons" element={<AdminSalonList />} />
          <Route path="salons/:salonId" element={<AdminSalonDetail />} />
        </Route>

        {/* 不明なパス */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster />
    </>
  );
}
