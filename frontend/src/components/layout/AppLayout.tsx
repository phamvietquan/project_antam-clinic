import { ReactNode, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  CalendarCheck,
  CalendarPlus,
  LayoutDashboard,
  LogOut,
  Menu,
  Pill,
  Receipt,
  Stethoscope,
  UserCheck,
  UserCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getInitials, getRoleHomePath, getRoleLabel } from '../../utils/role';
import { BrandLogo } from '../common/BrandLogo';

interface AppLayoutProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
}

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  badge?: string;
  disabled?: boolean;
}

const ADMIN_NAV_ITEMS: NavItem[] = [
  { to: '/admin', label: 'Tổng quan', icon: LayoutDashboard, end: true },
  { to: '/admin/appointments', label: 'Điều phối lịch khám', icon: CalendarCheck },
  { to: '/admin/invoices', label: 'Quản lý hóa đơn', icon: Receipt },
  { to: '/admin/doctors', label: 'Quản lý bác sĩ', icon: UserCheck },
  { to: '/admin/specialties', label: 'Chuyên khoa', icon: Stethoscope },
  { to: '/admin/medicines', label: 'Danh mục thuốc', icon: Pill },
  { to: '/profile', label: 'Hồ sơ cá nhân', icon: UserCircle },
];

const PATIENT_NAV_ITEMS: NavItem[] = [
  { to: '/patient', label: 'Tổng quan', icon: LayoutDashboard, end: true },
  { to: '/patient/booking', label: 'Đặt lịch khám', icon: CalendarPlus },
  { to: '/patient/appointments', label: 'Lịch hẹn của tôi', icon: CalendarCheck },
  { to: '/patient/invoices', label: 'Hóa đơn khám', icon: Receipt },
  { to: '/profile', label: 'Hồ sơ cá nhân', icon: UserCircle },
];

const DOCTOR_NAV_ITEMS: NavItem[] = [
  { to: '/doctor', label: 'Bảng làm việc', icon: LayoutDashboard, end: true },
  { to: '/profile', label: 'Hồ sơ bác sĩ', icon: UserCircle },
];

export function AppLayout({ children, title, subtitle, actions }: AppLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  if (!user) {
    return <div className="min-h-screen bg-page">{children}</div>;
  }

  // Admin uses Stitch 4A fixed 240px left sidebar
  if (user.role === 'ADMIN') {
    const renderSidebarNav = (onNavigate?: () => void) => (
      <nav aria-label="Điều hướng quản trị" className="p-3 flex flex-col gap-1">
        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          if (item.disabled) {
            return (
              <div
                key={item.to}
                title="Sẽ triển khai ở các tuần tiếp theo theo lộ trình"
                className="h-10 px-3 rounded-lg text-ink-muted/70 text-sm font-medium inline-flex items-center justify-between cursor-not-allowed select-none"
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span className="px-1.5 py-0.5 rounded bg-status-completedBg text-[11px] font-medium text-ink-muted">
                    {item.badge}
                  </span>
                )}
              </div>
            );
          }

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `h-10 px-3 rounded-lg text-sm font-medium inline-flex items-center gap-2.5 transition-colors ${
                  isActive
                    ? 'bg-primary-light text-primary'
                    : 'text-ink-secondary hover:text-ink hover:bg-page'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    );

    return (
      <div className="min-h-screen bg-page flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-60 shrink-0 bg-surface border-r border-border min-h-screen flex-col justify-between sticky top-0 self-start print:hidden">
          <div>
            <div className="h-16 px-4 border-b border-border flex items-center">
              <Link to="/admin" className="min-w-0">
                <BrandLogo variant="sidebar" subtitle="An Tâm Clinic — Quản trị" />
              </Link>
            </div>
            {renderSidebarNav()}
          </div>

          <div className="p-3 border-t border-border space-y-2">
            <Link
              to="/profile"
              className="p-2 rounded-lg bg-page border border-border flex items-center gap-2.5 hover:border-slate-300 transition-colors"
            >
              <div className="w-8 h-8 rounded-lg bg-surface border border-border flex items-center justify-center shrink-0 text-xs font-semibold text-primary">
                {getInitials(user.full_name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-ink truncate">{user.full_name}</p>
                <p className="text-[11px] text-ink-muted truncate">{getRoleLabel(user.role)}</p>
              </div>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full h-9 px-3 rounded-lg border border-border bg-surface text-xs font-medium text-ink-secondary hover:text-status-dangerText hover:border-red-200 hover:bg-status-dangerBg inline-flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Đăng xuất
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex print:hidden">
            <div
              className="fixed inset-0 bg-slate-900/40"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative w-64 max-w-[85vw] bg-surface border-r border-border min-h-screen flex flex-col justify-between z-10">
              <div>
                <div className="h-16 px-4 border-b border-border flex items-center justify-between gap-2">
                  <BrandLogo variant="sidebar" subtitle="An Tâm Clinic" />
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-ink-muted hover:text-ink hover:bg-page"
                    aria-label="Đóng menu"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {renderSidebarNav(() => setMobileMenuOpen(false))}
              </div>
              <div className="p-3 border-t border-border">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full h-10 px-3 rounded-lg border border-border text-sm font-medium text-ink-secondary hover:text-status-dangerText hover:bg-status-dangerBg inline-flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Đăng xuất
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="h-16 bg-surface border-b border-border px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20 print:hidden">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden w-9 h-9 rounded-lg border border-border inline-flex items-center justify-center text-ink-secondary hover:text-ink hover:bg-page"
                aria-label="Mở menu điều hướng"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                {title && <h1 className="text-base sm:text-lg font-semibold text-ink truncate">{title}</h1>}
                {subtitle && <p className="text-xs text-ink-muted truncate">{subtitle}</p>}
              </div>
            </div>
            {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
          </header>

          <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto print:p-0 print:max-w-none">{children}</main>
        </div>
      </div>
    );
  }

  // Patient & Doctor top-navigation layout
  const navItems = user.role === 'DOCTOR' ? DOCTOR_NAV_ITEMS : PATIENT_NAV_ITEMS;

  return (
    <div className="min-h-screen bg-page flex flex-col print:bg-white">
      <header className="bg-surface border-b border-border sticky top-0 z-20 print:hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link to={getRoleHomePath(user.role)}>
              <BrandLogo
                variant="header"
                subtitle={user.role === 'DOCTOR' ? 'Cổng Bác sĩ' : 'Cổng Bệnh nhân'}
              />
            </Link>

            <nav className="hidden sm:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `h-9 px-3 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors ${
                        isActive
                          ? 'bg-primary-light text-primary'
                          : 'text-ink-secondary hover:text-ink hover:bg-page'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/profile"
              className="hidden md:flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-page transition-colors"
            >
              <div className="w-8 h-8 rounded-lg bg-primary-light border border-primary/20 flex items-center justify-center text-xs font-semibold text-primary">
                {getInitials(user.full_name)}
              </div>
              <div className="text-left">
                <p className="text-xs font-medium text-ink leading-tight">{user.full_name}</p>
                <p className="text-[11px] text-ink-muted leading-tight">
                  {getRoleLabel(user.role)}
                </p>
              </div>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="h-9 px-3 rounded-lg border border-border bg-surface text-xs font-medium text-ink-secondary hover:text-status-dangerText hover:border-red-200 hover:bg-status-dangerBg inline-flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </div>

        {/* Mobile sub-nav */}
        <div className="sm:hidden border-t border-border px-4 py-2 flex items-center gap-2 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `h-8 px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
                    isActive
                      ? 'bg-primary-light text-primary'
                      : 'text-ink-secondary hover:bg-page'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </NavLink>
            );
          })}
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6 print:max-w-none print:px-0 print:py-0 print:space-y-0">
        {(title || actions) && (
          <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
            <div>
              {title && <h1 className="text-xl font-semibold text-ink">{title}</h1>}
              {subtitle && <p className="text-sm text-ink-secondary mt-0.5">{subtitle}</p>}
            </div>
            {actions && <div className="flex items-center gap-2">{actions}</div>}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
