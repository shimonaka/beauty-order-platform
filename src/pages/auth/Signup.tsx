import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Loader2, Store, Truck } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/utils/cn';

const signupSchema = z.object({
  email: z.string().email('有効なメールアドレスを入力してください'),
  password: z.string().min(8, 'パスワードは8文字以上で入力してください'),
  confirmPassword: z.string(),
  displayName: z.string().min(1, '表示名を入力してください'),
  role: z.enum(['salon', 'dealer']),
}).refine(data => data.password === data.confirmPassword, {
  message: 'パスワードが一致しません',
  path: ['confirmPassword'],
});

type SignupForm = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      role: 'salon',
    },
  });

  const selectedRole = watch('role');

  const onSubmit = async (data: SignupForm) => {
    try {
      setError(null);
      await signup(data.email, data.password, data.role, data.displayName);
      // Navigate to profile setup
      navigate(data.role === 'salon' ? '/salon' : '/dealer');
    } catch (err) {
      setError(err instanceof Error ? err.message : '登録に失敗しました');
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side - Illustration */}
      <div className="hidden lg:flex lg:flex-1 bg-gradient-to-br from-dealer-400 via-dealer-500 to-dealer-600 items-center justify-center p-12">
        <div className="max-w-lg text-white">
          <h2 className="text-4xl font-bold mb-6">三者がWin-Win-Win</h2>
          <p className="text-lg text-white/90 mb-8">
            美容室、ディーラー、そして当社。
            全員にメリットのあるプラットフォームです。
          </p>
          <div className="space-y-6">
            <div className="bg-white/10 rounded-xl p-4">
              <h3 className="font-bold mb-2">美容室</h3>
              <p className="text-sm text-white/80">
                発注がラクになる。忘れない。在庫切れしない。
              </p>
            </div>
            <div className="bg-white/10 rounded-xl p-4">
              <h3 className="font-bold mb-2">ディーラー</h3>
              <p className="text-sm text-white/80">
                御用聞きから解放。先回り提案で取引拡大。
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12">
        <div className="w-full max-w-md space-y-8">
          {/* Logo */}
          <div className="text-center">
            <div className="mx-auto w-16 h-16 bg-gradient-to-br from-dealer-400 to-dealer-600 rounded-2xl flex items-center justify-center mb-4">
              <span className="text-white font-bold text-2xl">B</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">新規アカウント作成</h1>
            <p className="mt-2 text-gray-600">無料でご利用いただけます</p>
          </div>

          {/* Error message */}
          {error && (
            <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Role selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                アカウントの種類
              </label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setValue('role', 'salon')}
                  className={cn(
                    'flex flex-col items-center p-4 rounded-xl border-2 transition-all',
                    selectedRole === 'salon'
                      ? 'border-salon-500 bg-salon-50'
                      : 'border-gray-200 hover:border-gray-300'
                  )}
                >
                  <Store
                    size={32}
                    className={selectedRole === 'salon' ? 'text-salon-600' : 'text-gray-400'}
                  />
                  <span
                    className={cn(
                      'mt-2 font-medium',
                      selectedRole === 'salon' ? 'text-salon-700' : 'text-gray-600'
                    )}
                  >
                    美容室
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setValue('role', 'dealer')}
                  className={cn(
                    'flex flex-col items-center p-4 rounded-xl border-2 transition-all',
                    selectedRole === 'dealer'
                      ? 'border-dealer-500 bg-dealer-50'
                      : 'border-gray-200 hover:border-gray-300'
                  )}
                >
                  <Truck
                    size={32}
                    className={selectedRole === 'dealer' ? 'text-dealer-600' : 'text-gray-400'}
                  />
                  <span
                    className={cn(
                      'mt-2 font-medium',
                      selectedRole === 'dealer' ? 'text-dealer-700' : 'text-gray-600'
                    )}
                  >
                    ディーラー
                  </span>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="displayName" className="block text-sm font-medium text-gray-700 mb-1">
                {selectedRole === 'salon' ? '店舗名' : '会社名'}
              </label>
              <input
                id="displayName"
                type="text"
                {...register('displayName')}
                className={cn(
                  'block w-full px-4 py-3 rounded-xl border bg-white text-gray-900 placeholder-gray-400',
                  'focus:outline-none focus:ring-2 focus:ring-salon-500 focus:border-transparent',
                  errors.displayName ? 'border-red-300' : 'border-gray-300'
                )}
                placeholder={selectedRole === 'salon' ? '美容室○○' : '株式会社○○'}
              />
              {errors.displayName && (
                <p className="mt-1 text-sm text-red-600">{errors.displayName.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                メールアドレス
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                {...register('email')}
                className={cn(
                  'block w-full px-4 py-3 rounded-xl border bg-white text-gray-900 placeholder-gray-400',
                  'focus:outline-none focus:ring-2 focus:ring-salon-500 focus:border-transparent',
                  errors.email ? 'border-red-300' : 'border-gray-300'
                )}
                placeholder="email@example.com"
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                パスワード
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  {...register('password')}
                  className={cn(
                    'block w-full px-4 py-3 pr-12 rounded-xl border bg-white text-gray-900 placeholder-gray-400',
                    'focus:outline-none focus:ring-2 focus:ring-salon-500 focus:border-transparent',
                    errors.password ? 'border-red-300' : 'border-gray-300'
                  )}
                  placeholder="8文字以上"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
                パスワード（確認）
              </label>
              <input
                id="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                {...register('confirmPassword')}
                className={cn(
                  'block w-full px-4 py-3 rounded-xl border bg-white text-gray-900 placeholder-gray-400',
                  'focus:outline-none focus:ring-2 focus:ring-salon-500 focus:border-transparent',
                  errors.confirmPassword ? 'border-red-300' : 'border-gray-300'
                )}
                placeholder="パスワードを再入力"
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-sm text-red-600">{errors.confirmPassword.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={cn(
                'w-full flex items-center justify-center px-4 py-3 rounded-xl',
                'bg-gradient-to-r text-white font-medium',
                selectedRole === 'salon'
                  ? 'from-salon-500 to-salon-600 hover:from-salon-600 hover:to-salon-700 shadow-salon-500/30'
                  : 'from-dealer-500 to-dealer-600 hover:from-dealer-600 hover:to-dealer-700 shadow-dealer-500/30',
                'transition-all focus:outline-none focus:ring-2 focus:ring-offset-2',
                selectedRole === 'salon' ? 'focus:ring-salon-500' : 'focus:ring-dealer-500',
                'disabled:opacity-50 disabled:cursor-not-allowed shadow-lg'
              )}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="animate-spin mr-2" size={20} />
                  登録中...
                </>
              ) : (
                '無料で登録'
              )}
            </button>
          </form>

          {/* Login link */}
          <p className="text-center text-sm text-gray-600">
            既にアカウントをお持ちの方は{' '}
            <Link to="/login" className="text-salon-600 hover:text-salon-700 font-medium">
              ログイン
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
