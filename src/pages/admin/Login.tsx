// トピー商事：ログイン画面（担当者選択）
import { useNavigate } from 'react-router-dom';
import { User } from 'lucide-react';
import { getStaffs, loginAsStaff, type Staff } from '@/utils/demoStorage';
import { useState, useEffect } from 'react';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [staffs, setStaffs] = useState<Staff[]>([]);

  useEffect(() => {
    setStaffs(getStaffs());
  }, []);

  const handleLogin = (staffId: string) => {
    const staff = loginAsStaff(staffId);
    if (staff) {
      navigate('/admin/orders');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        {/* ヘッダー */}
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-dealer-400 to-dealer-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-2xl">T</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">トピー商事</h1>
          <p className="mt-2 text-gray-600">発注管理システム</p>
        </div>

        {/* 担当者選択 */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <p className="text-center text-gray-600 mb-6">
            担当者を選択してログイン
          </p>

          <div className="space-y-3">
            {staffs.map((staff) => (
              <button
                key={staff.id}
                onClick={() => handleLogin(staff.id)}
                className="w-full flex items-center space-x-4 p-4 rounded-xl border-2 border-gray-100 hover:border-dealer-300 hover:bg-dealer-50 transition-all text-left"
              >
                <div className="w-12 h-12 bg-dealer-100 rounded-full flex items-center justify-center">
                  <User className="text-dealer-600" size={24} />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{staff.name}</p>
                  <p className="text-sm text-gray-500">{staff.email}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 説明 */}
        <div className="bg-blue-50 rounded-xl p-4 text-sm text-blue-800">
          <p className="font-medium mb-2">デモ環境</p>
          <p className="text-blue-700">
            各担当者は自分の担当店舗・発注のみ閲覧できます。<br />
            他の担当者の情報は見えません。
          </p>
        </div>
      </div>
    </div>
  );
}
