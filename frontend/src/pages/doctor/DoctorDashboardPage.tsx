import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  Loader2,
  RefreshCw,
  Search,
  Stethoscope,
  UserCircle,
} from 'lucide-react';
import { getApiErrorMessage } from '../../api/client';
import {
  getDoctorAppointmentsApi,
  getDoctorDashboardApi,
} from '../../api/doctor.api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AppLayout } from '../../components/layout/AppLayout';
import { useAuth } from '../../contexts/AuthContext';
import { AppointmentStatus } from '../../types/appointment';
import { PaginationMeta } from '../../types/catalog';
import {
  DoctorAppointmentItem,
  DoctorDashboardStats,
} from '../../types/examination';
import {
  formatDateVi,
  getAppointmentStatusMeta,
  getVietnamTodayDateString,
} from '../../utils/appointment';

type QueueTab = 'CONFIRMED' | 'COMPLETED' | 'ALL';

const QUEUE_TABS: Array<{ value: QueueTab; label: string }> = [
  { value: 'CONFIRMED', label: 'Chờ khám' },
  { value: 'COMPLETED', label: 'Đã hoàn thành' },
  { value: 'ALL', label: 'Tất cả' },
];

export function DoctorDashboardPage() {
  const { user } = useAuth();
  const profile = user?.doctor_profile;
  const todayVn = useMemo(() => getVietnamTodayDateString(0), []);

  const [stats, setStats] = useState<DoctorDashboardStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  const [items, setItems] = useState<DoctorAppointmentItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });
  const [statusTab, setStatusTab] = useState<QueueTab>('CONFIRMED');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [loadingQueue, setLoadingQueue] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    setLoadingStats(true);
    try {
      const data = await getDoctorDashboardApi();
      setStats(data);
    } catch {
      // Non-blocking
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const fetchQueue = useCallback(async () => {
    setLoadingQueue(true);
    setError(null);
    try {
      const data = await getDoctorAppointmentsApi({
        status: statusTab === 'ALL' ? undefined : (statusTab as AppointmentStatus),
        date: dateFilter || undefined,
        search: search.trim() || undefined,
        page,
        limit: 12,
      });
      setItems(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải hàng đợi khám của bạn'));
    } finally {
      setLoadingQueue(false);
    }
  }, [statusTab, dateFilter, search, page]);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchQueue();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchQueue]);

  return (
    <AppLayout
      title={`Xin chào, ${user?.full_name ?? 'Bác sĩ'}`}
      subtitle={`${profile?.specialty_name ?? 'Bác sĩ'} · Hàng đợi khám công bằng theo đúng khung giờ đặt`}
      actions={
        <>
          <button
            type="button"
            onClick={() => {
              void fetchDashboard();
              void fetchQueue();
            }}
            className="clinic-btn-secondary"
          >
            <RefreshCw className="w-4 h-4" />
            Làm mới
          </button>
          <Link to="/profile" className="clinic-btn-secondary">
            <UserCircle className="w-4 h-4" />
            Hồ sơ bác sĩ
          </Link>
        </>
      }
    >
      <div className="space-y-6">
        {/* KPI Strip (SRS 7.5) */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="clinic-card p-5 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-ink-muted">Chờ khám hôm nay</p>
              <p className="text-2xl font-semibold text-ink tabular-nums">
                {loadingStats ? (
                  <Loader2 className="w-5 h-5 animate-spin text-primary mt-1" />
                ) : (
                  stats?.waiting_today ?? 0
                )}
              </p>
              <p className="text-xs text-ink-secondary tabular-nums">
                Ngày {formatDateVi(todayVn)} · {stats?.total_confirmed_upcoming ?? 0} ca sắp tới
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
              <CalendarClock className="w-5 h-5" />
            </div>
          </div>

          <div className="clinic-card p-5 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-ink-muted">Đã khám hôm nay</p>
              <p className="text-2xl font-semibold text-ink tabular-nums">
                {loadingStats ? (
                  <Loader2 className="w-5 h-5 animate-spin text-primary mt-1" />
                ) : (
                  stats?.completed_today ?? 0
                )}
              </p>
              <p className="text-xs text-ink-secondary">Ca hoàn tất & đã xuất hóa đơn</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-status-confirmedBg text-status-confirmedText flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="clinic-card p-5 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-ink-muted">Tổng ca hôm qua</p>
              <p className="text-2xl font-semibold text-ink tabular-nums">
                {loadingStats ? (
                  <Loader2 className="w-5 h-5 animate-spin text-primary mt-1" />
                ) : (
                  stats?.total_yesterday ?? 0
                )}
              </p>
              <p className="text-xs text-ink-secondary">
                {profile?.is_available ? 'Đang sẵn sàng nhận lịch' : 'Đang tạm ngưng nhận lịch'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-status-completedBg text-ink-secondary flex items-center justify-center shrink-0">
              <ClipboardList className="w-5 h-5" />
            </div>
          </div>
        </section>

        {error && (
          <div className="p-4 rounded-lg bg-status-dangerBg border border-red-200 text-sm text-status-dangerText">
            {error}
          </div>
        )}

        {/* Queue Controls */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="clinic-card p-1.5 inline-flex items-center gap-1">
              {QUEUE_TABS.map((tab) => {
                const active = statusTab === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => {
                      setStatusTab(tab.value);
                      setPage(1);
                    }}
                    className={`h-8 px-3.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                      active
                        ? 'bg-primary-light text-primary'
                        : 'text-ink-secondary hover:text-ink hover:bg-page'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <div className="relative flex-1 md:w-56">
                <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Tìm tên, SĐT bệnh nhân..."
                  className="clinic-input pl-9"
                />
              </div>

              <input
                type="date"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setPage(1);
                }}
                className="clinic-input w-40 tabular-nums"
                aria-label="Lọc theo ngày khám"
              />

              <button
                type="button"
                onClick={() => {
                  setDateFilter((prev) => (prev === todayVn ? '' : todayVn));
                  setPage(1);
                }}
                className={`h-10 px-3 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                  dateFilter === todayVn
                    ? 'bg-primary-light border-primary/30 text-primary'
                    : 'bg-surface border-border text-ink-secondary hover:bg-page'
                }`}
              >
                {dateFilter === todayVn ? 'Đang lọc: Hôm nay' : 'Chỉ hôm nay'}
              </button>
            </div>
          </div>

          {/* Fair Queue List */}
          <div className="clinic-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-page text-xs font-medium text-ink-muted">
                    <th className="py-3 px-4 whitespace-nowrap">Ngày & Giờ</th>
                    <th className="py-3 px-4 min-w-[200px]">Bệnh nhân</th>
                    <th className="py-3 px-4 min-w-[260px]">Triệu chứng ban đầu</th>
                    <th className="py-3 px-4 whitespace-nowrap">Trạng thái</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-sm">
                  {loadingQueue ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-ink-muted">
                        <span className="inline-flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin text-primary" />
                          Đang tải hàng đợi khám...
                        </span>
                      </td>
                    </tr>
                  ) : items.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-ink-muted">
                        {statusTab === 'CONFIRMED'
                          ? 'Hiện không có ca nào trong hàng đợi chờ khám.'
                          : 'Không có lịch khám nào phù hợp với bộ lọc hiện tại.'}
                      </td>
                    </tr>
                  ) : (
                    items.map((item) => {
                      const statusMeta = getAppointmentStatusMeta(item.status);
                      return (
                        <tr key={item.id} className="hover:bg-page/60 transition-colors align-top">
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="space-y-0.5 tabular-nums">
                              <p className="font-semibold text-primary inline-flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5" />
                                {item.time_slot}
                              </p>
                              <p className="text-xs text-ink-secondary inline-flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-ink-muted" />
                                {formatDateVi(item.appointment_date)}
                              </p>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-medium text-ink">{item.patient_name}</p>
                            <p className="text-xs text-ink-muted tabular-nums">
                              {item.patient_phone || item.patient_email}
                            </p>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                              {item.symptoms}
                            </p>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-col items-start gap-1">
                              <StatusBadge variant={statusMeta.variant} label={statusMeta.label} />
                              {item.invoice && (
                                <span className="text-[11px] text-ink-muted tabular-nums">
                                  {item.invoice.amount.toLocaleString('vi-VN')}đ (
                                  {item.invoice.payment_status === 'PAID'
                                    ? 'Đã TT'
                                    : 'Chưa TT'}
                                  )
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <Link
                              to={`/doctor/appointments/${item.id}`}
                              className={
                                item.status === 'CONFIRMED'
                                  ? 'h-8 px-3 rounded-lg bg-primary text-white text-xs font-medium hover:bg-primary-hover inline-flex items-center gap-1.5 transition-colors'
                                  : 'h-8 px-3 rounded-lg border border-border bg-surface text-xs font-medium text-ink-secondary hover:text-primary hover:border-primary/40 inline-flex items-center gap-1.5 transition-colors'
                              }
                            >
                              {item.status === 'CONFIRMED' ? (
                                <>
                                  <Stethoscope className="w-3.5 h-3.5" />
                                  Bắt đầu khám
                                </>
                              ) : (
                                <>
                                  Xem hồ sơ
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </>
                              )}
                            </Link>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-3 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
              <span className="tabular-nums">
                Tổng cộng <strong className="text-ink">{pagination.total}</strong> ca · Sắp xếp
                công bằng theo giờ đặt · Trang{' '}
                <strong className="text-ink">
                  {pagination.page}/{pagination.totalPages}
                </strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 px-3 rounded-lg border border-border bg-surface text-ink disabled:opacity-40 hover:bg-page"
                >
                  Trước
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="h-8 px-3 rounded-lg border border-border bg-surface text-ink disabled:opacity-40 hover:bg-page"
                >
                  Sau
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </AppLayout>
  );
}
