import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Mail, ShieldCheck } from 'lucide-react';
import {
  forgotPasswordApi,
  resetPasswordApi,
  verifyOtpApi,
} from '../../api/auth.api';
import { getApiErrorMessage, getApiFieldErrors } from '../../api/client';
import { BrandLogo } from '../../components/common/BrandLogo';

type Step = 'EMAIL' | 'OTP' | 'RESET';

export function ForgotPasswordPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>('EMAIL');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleRequestOtp = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    setFieldErrors({});

    if (!email.trim()) {
      setFieldErrors({ email: 'Vui lòng nhập email đã đăng ký' });
      return;
    }

    setSubmitting(true);
    try {
      const message = await forgotPasswordApi(email.trim());
      setInfoMessage(message);
      setOtp('');
      setStep('OTP');
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Không thể gửi mã OTP'));
      setFieldErrors(getApiFieldErrors(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    if (!/^\d{6}$/.test(otp.trim())) {
      setFieldErrors({ otp: 'Mã OTP phải gồm đúng 6 chữ số' });
      return;
    }

    setSubmitting(true);
    try {
      const data = await verifyOtpApi(email.trim(), otp.trim());
      setResetToken(data.resetToken);
      setInfoMessage('Xác thực OTP thành công. Vui lòng đặt mật khẩu mới trong vòng 5 phút.');
      setStep('RESET');
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Mã OTP không chính xác'));
      setFieldErrors(getApiFieldErrors(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    const nextErrors: Record<string, string> = {};
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      nextErrors.newPassword = 'Mật khẩu tối thiểu 8 ký tự, gồm cả chữ cái và chữ số';
    }
    if (newPassword !== confirmPassword) {
      nextErrors.confirmPassword = 'Mật khẩu xác nhận không khớp';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await resetPasswordApi(resetToken, newPassword);
      navigate('/login', { replace: true, state: { resetSuccess: true } });
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Đặt lại mật khẩu thất bại'));
      setFieldErrors(getApiFieldErrors(error));
    } finally {
      setSubmitting(false);
    }
  };

  const steps: Array<{ id: Step; label: string }> = [
    { id: 'EMAIL', label: '1. Email' },
    { id: 'OTP', label: '2. Mã OTP' },
    { id: 'RESET', label: '3. Mật khẩu mới' },
  ];

  const currentIdx = steps.findIndex((s) => s.id === step);

  return (
    <main className="min-h-screen bg-page flex flex-col items-center justify-center px-4 py-12">
      <article className="w-full max-w-[440px] bg-surface border border-border rounded-lg p-8 flex flex-col gap-6">
        <header className="flex flex-col items-center text-center gap-4">
          <Link to="/">
            <BrandLogo variant="auth" />
          </Link>
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold text-ink tracking-tight">Quên mật khẩu</h1>
            <p className="text-sm text-ink-secondary">
              Khôi phục quyền truy cập qua mã xác nhận OTP 6 số
            </p>
          </div>
        </header>

        {/* Step Indicator */}
        <div className="grid grid-cols-3 gap-2">
          {steps.map((item, idx) => {
            const isActive = idx === currentIdx;
            const isDone = idx < currentIdx;
            return (
              <div
                key={item.id}
                className={`px-2 py-1.5 rounded-lg border text-center text-xs font-medium ${
                  isActive
                    ? 'bg-primary-light border-primary/30 text-primary'
                    : isDone
                      ? 'bg-status-confirmedBg border-emerald-200 text-status-confirmedText'
                      : 'bg-page border-border text-ink-muted'
                }`}
              >
                {item.label}
              </div>
            );
          })}
        </div>

        {infoMessage && (
          <div className="px-3.5 py-2.5 rounded-lg bg-primary-light border border-primary/20 text-xs text-primary flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{infoMessage}</span>
          </div>
        )}

        {step === 'EMAIL' && (
          <form onSubmit={handleRequestOtp} className="flex flex-col gap-4" noValidate>
            <div className="flex flex-col gap-1">
              <label htmlFor="fp-email" className="text-[13px] font-medium text-ink">
                Email tài khoản
              </label>
              <input
                id="fp-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vidu@email.com"
                autoComplete="email"
                className={`clinic-input ${fieldErrors.email ? 'border-status-dangerText' : ''}`}
              />
              {fieldErrors.email && (
                <span role="alert" className="text-xs text-status-dangerText">
                  {fieldErrors.email}
                </span>
              )}
            </div>

            {errorMessage && (
              <p role="alert" className="text-xs text-status-dangerText">
                {errorMessage}
              </p>
            )}

            <button type="submit" disabled={submitting} className="clinic-btn-primary w-full">
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang gửi mã OTP...
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4" />
                  Gửi mã xác nhận OTP
                </>
              )}
            </button>
          </form>
        )}

        {step === 'OTP' && (
          <form onSubmit={handleVerifyOtp} className="flex flex-col gap-4" noValidate>
            <div className="p-3 rounded-lg bg-page border border-border text-xs text-ink-secondary">
              Mã OTP 6 số đã được gửi tới <strong className="text-ink">{email}</strong>. Mã có hiệu
              lực trong 10 phút (tối đa 5 lần nhập sai).
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="fp-otp" className="text-[13px] font-medium text-ink">
                Mã OTP (6 chữ số)
              </label>
              <input
                id="fp-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className={`clinic-input text-center tracking-[0.4em] font-semibold tabular-nums ${
                  fieldErrors.otp ? 'border-status-dangerText' : ''
                }`}
              />
              {fieldErrors.otp && (
                <span role="alert" className="text-xs text-status-dangerText">
                  {fieldErrors.otp}
                </span>
              )}
            </div>

            {errorMessage && (
              <p role="alert" className="text-xs text-status-dangerText">
                {errorMessage}
              </p>
            )}

            <button type="submit" disabled={submitting} className="clinic-btn-primary w-full">
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang xác thực...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  Xác thực mã OTP
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep('EMAIL');
                setErrorMessage(null);
                setInfoMessage(null);
              }}
              className="clinic-btn-secondary w-full"
            >
              Gửi lại mã hoặc đổi email
            </button>
          </form>
        )}

        {step === 'RESET' && (
          <form onSubmit={handleResetPassword} className="flex flex-col gap-4" noValidate>
            <div className="flex flex-col gap-1">
              <label htmlFor="fp-new-password" className="text-[13px] font-medium text-ink">
                Mật khẩu mới
              </label>
              <div className="relative">
                <input
                  id="fp-new-password"
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Tối thiểu 8 ký tự (có chữ và số)"
                  autoComplete="new-password"
                  className={`clinic-input pr-10 ${
                    fieldErrors.newPassword ? 'border-status-dangerText' : ''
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
              {fieldErrors.newPassword && (
                <span role="alert" className="text-xs text-status-dangerText">
                  {fieldErrors.newPassword}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="fp-confirm-password" className="text-[13px] font-medium text-ink">
                Xác nhận mật khẩu mới
              </label>
              <input
                id="fp-confirm-password"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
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

            <button type="submit" disabled={submitting} className="clinic-btn-primary w-full">
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang cập nhật mật khẩu...
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4" />
                  Đặt lại mật khẩu
                </>
              )}
            </button>
          </form>
        )}

        <footer className="pt-2 border-t border-border text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary-hover transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Quay lại trang đăng nhập
          </Link>
        </footer>
      </article>
    </main>
  );
}
