import { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || '';

interface GoogleSignInButtonProps {
  onCredential: (idToken: string) => Promise<void>;
  onError: (message: string) => void;
  disabled?: boolean;
}

export function GoogleSignInButton({ onCredential, onError, disabled }: GoogleSignInButtonProps) {
  const [showConfigHint, setShowConfigHint] = useState(false);

  if (GOOGLE_CLIENT_ID) {
    return (
      <div className={`w-full flex justify-center ${disabled ? 'pointer-events-none opacity-60' : ''}`}>
        <GoogleLogin
          onSuccess={(response) => {
            if (response.credential) {
              void onCredential(response.credential);
            } else {
              onError('Không nhận được mã xác thực từ Google.');
            }
          }}
          onError={() => {
            onError('Đăng nhập Google không thành công. Vui lòng thử lại.');
          }}
          width="376"
          text="continue_with"
          shape="rectangular"
          theme="outline"
          size="large"
        />
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setShowConfigHint(true)}
        className="relative w-full h-10 px-4 rounded-lg border border-slate-300 bg-surface hover:bg-page inline-flex items-center justify-center transition-colors disabled:opacity-50"
      >
        <svg className="w-4 h-4 absolute left-3.5" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
          />
        </svg>
        <span className="text-sm font-medium text-ink">Tiếp tục với Google</span>
      </button>

      {showConfigHint && (
        <p className="text-xs text-ink-muted text-center">
          Chưa cấu hình <code className="font-mono text-ink">VITE_GOOGLE_CLIENT_ID</code> trong{' '}
          <code className="font-mono text-ink">frontend/.env</code> và{' '}
          <code className="font-mono text-ink">GOOGLE_CLIENT_ID</code> ở backend.
        </p>
      )}
    </div>
  );
}
