import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, LogIn } from 'lucide-react';
import { getApiErrorMessage, getApiFieldErrors } from '../../api/client';
import { BrandLogo } from '../../components/common/BrandLogo';
import { GoogleSignInButton } from '../../components/common/GoogleSignInButton';
import { useAuth } from '../../contexts/AuthContext';
import { getRoleHomePath } from '../../utils/role';

export function LoginPage() {
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const fromState = location.state as { from?: { pathname?: string }; resetSuccess?: boolean } | null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    const nextFieldErrors: Record<string, string> = {};
    if (!email.trim()) nextFieldErrors.email = 'Vui lòng nhập email';
    if (!password) nextFieldErrors.password = 'Vui lòng nhập mật khẩu';
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login({ email: email.trim(), password });
      const target = fromState?.from?.pathname;
      if (target && target !== '/login' && target !== '/register') {
        navigate(target, { replace: true });
      } else {
        navigate(getRoleHomePath(loggedInUser.role), { replace: true });
      }
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Đăng nhập thất bại'));
      setFieldErrors(getApiFieldErrors(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = async (idToken: string) => {
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const loggedInUser = await loginWithGoogle(idToken);
      navigate(getRoleHomePath(loggedInUser.role), { replace: true });
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Đăng nhập Google thất bại'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-page flex flex-col items-center justify-center px-4 py-12">
      <article className="w-full max-w-[440px] bg-surface border border-border rounded-lg p-8 flex flex-col gap-6">
        <header className="flex flex-col items-center text-center gap-4">
          <Link to="/">
            <BrandLogo variant="auth" />
          </Link>
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold text-ink tracking-tight">Đăng nhập hệ thống</h1>
            <p className="text-sm text-ink-secondary">
              Dành cho Bệnh nhân, Bác sĩ và Quản trị viên
            </p>
          </div>
        </header>

        {fromState?.resetSuccess && (
          <div className="px-3.5 py-2.5 rounded-lg bg-status-confirmedBg text-status-confirmedText text-sm">
            Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.
          </div>
        )}

        <div className="flex flex-col gap-4">
          <GoogleSignInButton
            onCredential={handleGoogleCredential}
            onError={(msg) => setErrorMessage(msg)}
            disabled={submitting}
          />

          <div className="relative flex items-center">
            <div className="flex-grow border-t border-border" />
            <span className="shrink-0 px-3 text-xs text-ink-muted">
              Hoặc đăng nhập bằng email
            </span>
            <div className="flex-grow border-t border-border" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-1">
            <label htmlFor="login-email" className="text-[13px] font-medium text-ink">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vidu@email.com"
              autoComplete="email"
              aria-invalid={Boolean(fieldErrors.email)}
              className={`clinic-input ${
                fieldErrors.email ? 'border-status-dangerText focus:border-status-dangerText focus:ring-red-200' : ''
              }`}
            />
            {fieldErrors.email && (
              <span role="alert" className="text-xs text-status-dangerText">
                {fieldErrors.email}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="text-[13px] font-medium text-ink">
                Mật khẩu
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-primary hover:text-primary-hover transition-colors"
              >
                Quên mật khẩu?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                autoComplete="current-password"
                aria-invalid={Boolean(fieldErrors.password)}
                className={`clinic-input pr-10 ${
                  fieldErrors.password ? 'border-status-dangerText focus:border-status-dangerText focus:ring-red-200' : ''
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="absolute inset-y-0 right-0 w-10 flex items-center justify-center text-ink-muted hover:text-ink"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <span role="alert" className="text-xs text-status-dangerText">
                {fieldErrors.password}
              </span>
            )}
          </div>

          {errorMessage && (
            <p role="alert" className="text-xs text-status-dangerText">
              {errorMessage}
            </p>
          )}

          <button type="submit" disabled={submitting} className="clinic-btn-primary w-full mt-1">
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Đang đăng nhập...
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                Đăng nhập
              </>
            )}
          </button>
        </form>

        <footer className="pt-2 border-t border-border text-center space-y-2">
          <p className="text-sm text-ink-secondary">
            Chưa có tài khoản bệnh nhân?{' '}
            <Link
              to="/register"
              className="font-medium text-primary hover:text-primary-hover transition-colors"
            >
              Đăng ký ngay
            </Link>
          </p>
          <p className="text-xs text-ink-muted">
            Tài khoản Bác sĩ được cấp trực tiếp bởi Quản trị phòng khám.
          </p>
        </footer>
      </article>
    </main>
  );
}
