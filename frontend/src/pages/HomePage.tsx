import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  LogIn,
  Pill,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { getPublicSpecialtiesApi } from '../api/catalog.api';
import { apiClient, ApiResponse } from '../api/client';
import { BrandLogo } from '../components/common/BrandLogo';
import { useAuth } from '../contexts/AuthContext';
import { SpecialtyItem } from '../types/catalog';
import { getRoleHomePath } from '../utils/role';

interface HealthData {
  status: 'ok' | 'degraded';
  service: string;
  database: 'connected' | 'disconnected';
  counts: {
    specialties: number;
    doctors: number;
    medicines: number;
  };
  timestamp: string;
}

export function HomePage() {
  const { user, isAuthenticated } = useAuth();
  const [health, setHealth] = useState<HealthData | null>(null);
  const [specialties, setSpecialties] = useState<SpecialtyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOverview = async () => {
    setLoading(true);
    setError(null);
    try {
      const [healthRes, specList] = await Promise.all([
        apiClient.get<ApiResponse<HealthData>>('/health'),
        getPublicSpecialtiesApi().catch(() => [] as SpecialtyItem[]),
      ]);
      setHealth(healthRes.data.data);
      setSpecialties(specList);
    } catch {
      setError('Không thể kết nối tới Backend API. Hãy kiểm tra server đang chạy ở cổng 5000.');
      setHealth(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchOverview();
  }, []);

  const isHealthy = health?.status === 'ok' && health.database === 'connected';

  return (
    <div className="min-h-screen bg-page text-ink">
      <header className="bg-surface border-b border-border sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/">
            <BrandLogo variant="header" />
          </Link>

          <div className="flex items-center gap-2">
            {isAuthenticated && user ? (
              <Link to={getRoleHomePath(user.role)} className="clinic-btn-primary">
                Vào hệ thống
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="clinic-btn-secondary">
                  <LogIn className="w-4 h-4" />
                  Đăng nhập
                </Link>
                <Link to="/register" className="clinic-btn-primary">
                  <UserPlus className="w-4 h-4" />
                  <span className="hidden sm:inline">Đăng ký</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <section className="clinic-card p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-semibold text-ink tracking-tight">
                Hệ thống Quản lý Phòng khám An Tâm
              </h1>
              <p className="text-sm text-ink-secondary max-w-2xl">
                Quy trình khám bệnh ngoại trú cho 3 vai trò: Bệnh nhân, Bác sĩ và Quản trị viên.
                Đặt lịch công bằng theo khung giờ, kê đơn thuốc điện tử và thanh toán minh bạch sau khi khám.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {loading ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-status-completedBg text-status-completedText">
                  <Activity className="w-3.5 h-3.5 animate-pulse" />
                  Đang kiểm tra...
                </span>
              ) : isHealthy ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-status-confirmedBg text-status-confirmedText">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  API & MySQL sẵn sàng
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-status-dangerBg text-status-dangerText">
                  <XCircle className="w-3.5 h-3.5" />
                  Chưa kết nối đầy đủ
                </span>
              )}

              <button
                type="button"
                onClick={() => void fetchOverview()}
                disabled={loading}
                aria-label="Kiểm tra lại kết nối"
                className="h-8 w-8 rounded-lg border border-border bg-surface text-ink-secondary hover:text-ink hover:bg-page inline-flex items-center justify-center"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-lg bg-status-dangerBg border border-red-200 text-sm text-status-dangerText">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-lg bg-page border border-border flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-primary-light text-primary flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-ink-muted">Chuyên khoa hoạt động</p>
                <p className="text-xl font-semibold text-ink tabular-nums">
                  {health ? health.counts.specialties : '—'}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-page border border-border flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-primary-light text-primary flex items-center justify-center">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-ink-muted">Bác sĩ sẵn sàng</p>
                <p className="text-xl font-semibold text-ink tabular-nums">
                  {health ? health.counts.doctors : '—'}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-page border border-border flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-primary-light text-primary flex items-center justify-center">
                <Pill className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-ink-muted">Danh mục thuốc tham khảo</p>
                <p className="text-xl font-semibold text-ink tabular-nums">
                  {health ? health.counts.medicines : '—'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {specialties.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-ink">Các chuyên khoa đang tiếp nhận</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {specialties.map((spec) => (
                <article key={spec.id} className="clinic-card p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-ink">{spec.name}</h3>
                    <span className="text-xs text-primary font-medium tabular-nums">
                      {spec.doctor_count} bác sĩ
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary line-clamp-3">
                    {spec.description || 'Thăm khám và tư vấn chuyên sâu theo lịch hẹn.'}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}

        <section className="clinic-card p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary-light text-primary flex items-center justify-center">
              <CalendarClock className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-medium text-ink">Giờ làm việc phòng khám</p>
              <p className="text-xs text-ink-secondary tabular-nums">
                Sáng: 08:00 – 11:00 · Chiều: 14:00 – 16:00 (Thứ 2 – Chủ nhật)
              </p>
            </div>
          </div>

          {!isAuthenticated && (
            <Link to="/register" className="text-sm font-medium text-primary hover:text-primary-hover inline-flex items-center gap-1">
              Tạo tài khoản bệnh nhân <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </section>
      </main>
    </div>
  );
}
