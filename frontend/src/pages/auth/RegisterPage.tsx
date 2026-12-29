import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, UserPlus } from 'lucide-react';
import { getApiErrorMessage, getApiFieldErrors } from '../../api/client';
import { BrandLogo } from '../../components/common/BrandLogo';
import { GoogleSignInButton } from '../../components/common/GoogleSignInButton';
import { useAuth } from '../../contexts/AuthContext';
import { getRoleHomePath } from '../../utils/role';

export function RegisterPage() {
  const { register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    const nextErrors: Record<string, string> = {};
    if (fullName.trim().length < 2) {
      nextErrors.full_name = 'Họ và tên cần tối thiểu 2 ký tự';
    }
    if (!email.trim()) {
      nextErrors.email = 'Vui lòng nhập địa chỉ email';
    }
    if (phone.trim() && !/^\+?\d{9,15}$/.test(phone.trim())) {
      nextErrors.phone = 'Số điện thoại không hợp lệ (9–15 chữ số)';
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      nextErrors.password = 'Mật khẩu tối thiểu 8 ký tự, gồm cả chữ cái và chữ số';
    }
    if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Mật khẩu xác nhận không khớp';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() || undefined,
      });
      navigate(getRoleHomePath(user.role), { replace: true });
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Đăng ký tài khoản thất bại'));
      setFieldErrors(getApiFieldErrors(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = async (idToken: string) => {
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const user = await loginWithGoogle(idToken);
      navigate(getRoleHomePath(user.role), { replace: true });
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Đăng ký bằng Google thất bại'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-page flex flex-col items-center justify-center px-4 py-12">
      <article className="w-full max-w-[480px] bg-surface border border-border rounded-lg p-8 flex flex-col gap-6">
        <header className="flex flex-col items-center text-center gap-4">
          <Link to="/">
            <BrandLogo variant="auth" />
          </Link>
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold text-ink tracking-tight">
              Tạo tài khoản Bệnh nhân
            </h1>
            <p className="text-sm text-ink-secondary">
              Đăng ký để đặt lịch khám, xem đơn thuốc điện tử và thanh toán hóa đơn.
            </p>
          </div>
        </header>

        <div className="flex flex-col gap-4">
          <GoogleSignInButton
            onCredential={handleGoogleCredential}
            onError={(msg) => setErrorMessage(msg)}
            disabled={submitting}
          />

          <div className="relative flex items-center">
            <div className="flex-grow border-t border-border" />
            <span className="shrink-0 px-3 text-xs text-ink-muted">
              Hoặc đăng ký bằng email
            </span>
            <div className="flex-grow border-t border-border" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-1">
            <label htmlFor="reg-fullname" className="text-[13px] font-medium text-ink">
              Họ và tên <span className="text-status-dangerText">*</span>
            </label>
            <input
              id="reg-fullname"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nguyễn Văn An"
              autoComplete="name"
              className={`clinic-input ${
                fieldErrors.full_name ? 'border-status-dangerText' : ''
              }`}
            />
            {fieldErrors.full_name && (
              <span role="alert" className="text-xs text-status-dangerText">
                {fieldErrors.full_name}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="reg-email" className="text-[13px] font-medium text-ink">
                Email <span className="text-status-dangerText">*</span>
              </label>
              <input
                id="reg-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ten@email.com"
                autoComplete="email"
                className={`clinic-input ${fieldErrors.email ? 'border-status-dangerText' : ''}`}
              />
              {fieldErrors.email && (
                <span role="alert" className="text-xs text-status-dangerText">
                  {fieldErrors.email}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="reg-phone" className="text-[13px] font-medium text-ink">
                Số điện thoại
              </label>
              <input
                id="reg-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0912345678"
                autoComplete="tel"
                className={`clinic-input tabular-nums ${
                  fieldErrors.phone ? 'border-status-dangerText' : ''
                }`}
              />
              {fieldErrors.phone && (
                <span role="alert" className="text-xs text-status-dangerText">
                  {fieldErrors.phone}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="reg-password" className="text-[13px] font-medium text-ink">
              Mật khẩu <span className="text-status-dangerText">*</span>
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tối thiểu 8 ký tự (có chữ và số)"
                autoComplete="new-password"
                className={`clinic-input pr-10 ${
                  fieldErrors.password ? 'border-status-dangerText' : ''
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
            {fieldErrors.password ? (
              <span role="alert" className="text-xs text-status-dangerText">
                {fieldErrors.password}
              </span>
            ) : (
              <span className="text-xs text-ink-muted">
                Ít nhất 8 ký tự, bao gồm cả chữ cái và chữ số.
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="reg-confirm" className="text-[13px] font-medium text-ink">
              Xác nhận mật khẩu <span className="text-status-dangerText">*</span>
            </label>
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu"
              autoComplete="new-password"
              className={`clinic-input ${
                fieldErrors.confirmPassword ? 'border-status-dangerText' : ''
              }`}
            />
            {fieldErrors.confirmPassword && (
              <span role="alert" className="text-xs text-status-dangerText">
                {fieldErrors.confirmPassword}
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
                Đang tạo tài khoản...
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                Tạo tài khoản
              </>
            )}
          </button>
        </form>

        <footer className="pt-2 border-t border-border text-center space-y-2">
          <p className="text-sm text-ink-secondary">
            Đã có tài khoản?{' '}
            <Link
              to="/login"
              className="font-medium text-primary hover:text-primary-hover transition-colors"
            >
              Đăng nhập ngay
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
