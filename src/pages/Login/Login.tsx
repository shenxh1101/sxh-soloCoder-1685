import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, LogIn, Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useDataStore } from '@/store/dataStore';
import type { User as UserType } from '@/mock/types';
import { cn } from '@/lib/utils';

type Role = 'admin' | 'teacher' | 'parent';

const roleConfig: Record<Role, { label: string; color: string; bgColor: string }> = {
  admin: {
    label: '管理者',
    color: 'text-primary-600',
    bgColor: 'bg-primary-500',
  },
  teacher: {
    label: '教师',
    color: 'text-accent-600',
    bgColor: 'bg-accent-500',
  },
  parent: {
    label: '家长',
    color: 'text-success-600',
    bgColor: 'bg-success-500',
  },
};

export default function Login() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  const users = useDataStore((state) => state.users);

  const [role, setRole] = useState<Role>('admin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setError('');
  }, [role, username, password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim()) {
      setError('请输入用户名');
      return;
    }
    if (!password.trim()) {
      setError('请输入密码');
      return;
    }

    setIsLoading(true);

    await new Promise((resolve) => setTimeout(resolve, 600));

    const user = users.find(
      (u: UserType) =>
        u.username === username.trim() &&
        u.password === password &&
        u.role === role
    );

    if (user) {
      login(user);
      const redirectPaths: Record<Role, string> = {
        admin: '/admin',
        teacher: '/teacher',
        parent: '/parent',
      };
      navigate(redirectPaths[role], { replace: true });
    } else {
      setError('用户名或密码错误，请检查后重试');
      setIsLoading(false);
    }
  };

  const handleRoleChange = (newRole: Role) => {
    setRole(newRole);
    setUsername('');
    setPassword('');
  };

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-gradient-to-br from-primary-50 via-white to-accent-50">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary-400/30 rounded-full blur-3xl animate-pulse-slow" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-accent-400/30 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary-300/20 rounded-full blur-3xl" />
      </div>

      <div className="relative min-h-screen flex flex-col items-center justify-center px-4 py-8">
        <div
          className={cn(
            'w-full max-w-md transition-all duration-700 ease-out',
            mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          )}
        >
          <div className="text-center mb-8">
            <h1 className="font-display text-4xl font-bold mb-3 gradient-text">
              学智云
            </h1>
            <p className="text-gray-500 font-body">
              学员课时与考勤管理系统
            </p>
          </div>

          <div className="glass rounded-3xl shadow-2xl p-8 animate-slide-up">
            <div className="flex bg-gray-100 rounded-2xl p-1 mb-8">
              {(Object.keys(roleConfig) as Role[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleRoleChange(r)}
                  className={cn(
                    'flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all duration-300',
                    role === r
                      ? cn(
                          roleConfig[r].bgColor,
                          'text-white shadow-lg scale-105'
                        )
                      : 'text-gray-500 hover:text-gray-700'
                  )}
                >
                  {roleConfig[r].label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="label text-gray-700">用户名</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={`请输入${roleConfig[role].label}账号`}
                    className="input pl-12 pr-4 py-3 bg-white/50"
                    autoComplete="username"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="label text-gray-700">密码</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="请输入密码"
                    className="input pl-12 pr-12 py-3 bg-white/50"
                    autoComplete="current-password"
                    onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className="animate-slide-in bg-danger-50 border border-danger-200 text-danger-600 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
                  <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {error}
                </div>
              )}

              <div className="flex justify-end">
                <a
                  href="#"
                  onClick={(e) => e.preventDefault()}
                  className="text-sm text-primary-600 hover:text-primary-700 font-medium transition-colors"
                >
                  忘记密码？
                </a>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className={cn(
                  'w-full py-3.5 px-6 rounded-xl font-semibold text-white transition-all duration-300 flex items-center justify-center gap-2',
                  roleConfig[role].bgColor,
                  'hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0',
                  isLoading && 'opacity-70 cursor-not-allowed'
                )}
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    登录中...
                  </>
                ) : (
                  <>
                    <LogIn className="w-5 h-5" />
                    立即登录
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 pt-6 border-t border-gray-200">
              <p className="text-xs text-gray-400 text-center mb-3">测试账号</p>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-gray-50 rounded-lg p-2">
                  <p className="text-xs font-medium text-primary-600 mb-1">管理者</p>
                  <p className="text-xs text-gray-500">admin</p>
                  <p className="text-xs text-gray-400">123456</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-2">
                  <p className="text-xs font-medium text-accent-600 mb-1">教师</p>
                  <p className="text-xs text-gray-500">teacher1</p>
                  <p className="text-xs text-gray-400">123456</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-2">
                  <p className="text-xs font-medium text-success-600 mb-1">家长</p>
                  <p className="text-xs text-gray-500">parent1</p>
                  <p className="text-xs text-gray-400">123456</p>
                </div>
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-gray-400 mt-8">
            © 2026 学智云 · 学员课时与考勤管理系统
          </p>
        </div>
      </div>
    </div>
  );
}
