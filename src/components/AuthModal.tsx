import {useState} from 'react';
import {Lock, Mail, X} from 'lucide-react';
import {signInWithPassword, signUpWithPassword} from '../lib/devEngine';
import type {AuthSession} from '../types/food';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: (session: AuthSession) => void;
  hint?: string;
}

export function AuthModal({isOpen, onClose, onAuthenticated, hint}: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    try {
      if (mode === 'signin') {
        const session = await signInWithPassword(email, password);
        onAuthenticated(session);
        onClose();
      } else {
        const res = await signUpWithPassword(email, password);
        if (res.session) {
          onAuthenticated(res.session);
          onClose();
        } else if (res.needsConfirmation) {
          setInfo('Аккаунт создан. Проверьте почту для подтверждения и затем войдите.');
          setMode('signin');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось выполнить вход');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Вход в аккаунт"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-[#E6E1D8] px-6 py-4">
          <h2 className="text-lg font-extrabold text-[#18181B]">
            {mode === 'signin' ? 'Вход в Подачу' : 'Регистрация'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно входа"
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl bg-[#F2EFEA] text-[#18181B] hover:bg-[#E6E1D8] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {hint && (
            <p className="rounded-xl bg-[#FAF9F7] border border-[#E6E1D8] px-3.5 py-2.5 text-xs text-[#57534E]">
              {hint}
            </p>
          )}

          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F2EFEA] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`min-h-[36px] rounded-lg text-xs font-semibold cursor-pointer ${
                mode === 'signin' ? 'bg-white text-[#18181B] shadow-sm' : 'text-[#64605B]'
              }`}
            >
              Вход
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`min-h-[36px] rounded-lg text-xs font-semibold cursor-pointer ${
                mode === 'signup' ? 'bg-white text-[#18181B] shadow-sm' : 'text-[#64605B]'
              }`}
            >
              Регистрация
            </button>
          </div>

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-[#57534E]">
              Email
            </label>
            <div className="relative mt-1">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9C968E]"
                aria-hidden="true"
              />
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="min-h-[44px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] pl-10 pr-3.5 text-sm focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-semibold text-[#57534E]">
              Пароль
            </label>
            <div className="relative mt-1">
              <Lock
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9C968E]"
                aria-hidden="true"
              />
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Минимум 6 символов"
                className="min-h-[44px] w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F7] pl-10 pr-3.5 text-sm focus:border-[#EA580C] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </p>
          )}
          {info && (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              {info}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="min-h-[46px] w-full rounded-xl bg-[#EA580C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#C2410C] disabled:opacity-60 cursor-pointer"
          >
            {loading
              ? 'Подождите...'
              : mode === 'signin'
                ? 'Войти'
                : 'Создать аккаунт'}
          </button>
        </form>
      </div>
    </div>
  );
}
