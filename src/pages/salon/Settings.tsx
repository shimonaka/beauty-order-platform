import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Bell, User, Loader2, CheckCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

export default function SalonSettingsPage() {
  const { user } = useAuth();
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Notification settings state
  const [notifications, setNotifications] = useState({
    orderConfirmed: true,
    orderShipped: true,
    orderReminder: true,
    promotion: false,
  });

  const handleSave = async () => {
    setIsSaving(true);
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsSaving(false);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  return (
    <div className="p-4 lg:p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">設定</h1>
        <p className="text-gray-600 mt-1">アカウントと通知の設定</p>
      </div>

      {/* Success message */}
      {showSuccess && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center space-x-3">
          <CheckCircle className="text-green-600" size={24} />
          <p className="font-medium text-green-800">設定を保存しました</p>
        </div>
      )}

      {/* Profile section */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 bg-salon-100 rounded-xl flex items-center justify-center">
            <User className="text-salon-600" size={20} />
          </div>
          <h2 className="text-lg font-semibold text-gray-900">プロフィール</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              店舗名
            </label>
            <input
              type="text"
              defaultValue={user?.display_name || ''}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-gray-900"
              disabled
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              メールアドレス
            </label>
            <input
              type="email"
              defaultValue={user?.email || ''}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-gray-900"
              disabled
            />
          </div>
        </div>
      </div>

      {/* Notification settings */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 bg-salon-100 rounded-xl flex items-center justify-center">
            <Bell className="text-salon-600" size={20} />
          </div>
          <h2 className="text-lg font-semibold text-gray-900">通知設定</h2>
        </div>

        <div className="space-y-4">
          <NotificationToggle
            label="発注確認通知"
            description="ディーラーが発注を確認したときに通知"
            checked={notifications.orderConfirmed}
            onChange={(checked) =>
              setNotifications({ ...notifications, orderConfirmed: checked })
            }
          />
          <NotificationToggle
            label="発送通知"
            description="商品が発送されたときに通知"
            checked={notifications.orderShipped}
            onChange={(checked) =>
              setNotifications({ ...notifications, orderShipped: checked })
            }
          />
          <NotificationToggle
            label="発注リマインド"
            description="そろそろ発注時期のときに通知"
            checked={notifications.orderReminder}
            onChange={(checked) =>
              setNotifications({ ...notifications, orderReminder: checked })
            }
          />
          <NotificationToggle
            label="お知らせ・キャンペーン"
            description="新機能やキャンペーンのお知らせ"
            checked={notifications.promotion}
            onChange={(checked) =>
              setNotifications({ ...notifications, promotion: checked })
            }
          />
        </div>

        <button
          onClick={handleSave}
          disabled={isSaving}
          className={cn(
            'mt-6 flex items-center justify-center space-x-2 px-6 py-3 rounded-xl',
            'bg-gradient-to-r from-salon-500 to-salon-600 text-white font-medium',
            'hover:from-salon-600 hover:to-salon-700 transition-all',
            'focus:outline-none focus:ring-2 focus:ring-salon-500 focus:ring-offset-2',
            'disabled:opacity-50 disabled:cursor-not-allowed'
          )}
        >
          {isSaving ? (
            <>
              <Loader2 className="animate-spin" size={20} />
              <span>保存中...</span>
            </>
          ) : (
            <span>設定を保存</span>
          )}
        </button>
      </div>
    </div>
  );
}

function NotificationToggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
      <div>
        <p className="font-medium text-gray-900">{label}</p>
        <p className="text-sm text-gray-500">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-salon-500 focus:ring-offset-2',
          checked ? 'bg-salon-500' : 'bg-gray-200'
        )}
      >
        <span
          className={cn(
            'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out',
            checked ? 'translate-x-5' : 'translate-x-0'
          )}
        />
      </button>
    </div>
  );
}
