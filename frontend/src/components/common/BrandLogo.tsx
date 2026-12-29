interface BrandLogoProps {
  variant?: 'auth' | 'sidebar' | 'header';
  subtitle?: string;
}

export function BrandLogo({ variant = 'header', subtitle }: BrandLogoProps) {
  if (variant === 'auth') {
    return (
      <div className="flex flex-col items-center gap-2">
        <div
          className="w-11 h-11 rounded-[10px] bg-primary flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          <svg
            className="w-6 h-6 text-white"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 3l7 3v5c0 4.5-3 8.4-7 10-4-1.6-7-5.5-7-10V6l7-3z" />
            <path d="M12 8.5v7M8.5 12h7" />
          </svg>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-xl font-bold text-ink tracking-tight">An Tâm Clinic</span>
          <span className="text-xs text-ink-muted">
            {subtitle ?? 'Hệ thống Quản lý Phòng khám'}
          </span>
        </div>
      </div>
    );
  }

  if (variant === 'sidebar') {
    return (
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className="w-8 h-8 rounded-lg bg-primary-light border border-border flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          <svg
            className="w-4 h-4 text-primary"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </div>
        <span className="text-sm font-semibold text-ink truncate">
          {subtitle ?? 'An Tâm Clinic — Quản trị'}
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5">
      <div
        className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shrink-0"
        aria-hidden="true"
      >
        <svg
          className="w-5 h-5 text-white"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3l7 3v5c0 4.5-3 8.4-7 10-4-1.6-7-5.5-7-10V6l7-3z" />
          <path d="M12 8.5v7M8.5 12h7" />
        </svg>
      </div>
      <div>
        <p className="text-sm font-semibold text-ink leading-tight">An Tâm Clinic</p>
        <p className="text-xs text-ink-muted">
          {subtitle ?? 'Phòng khám Đa khoa & Trợ lý Y tế'}
        </p>
      </div>
    </div>
  );
}
