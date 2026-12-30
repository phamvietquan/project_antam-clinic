import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Banknote,
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  Loader2,
  Pill,
  Receipt,
  RefreshCw,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import {
  getAdminDoctorsApi,
  getAdminMedicinesApi,
  getAdminSpecialtiesApi,
} from '../../api/catalog.api';
import { getApiErrorMessage } from '../../api/client';
import { getAdminStatsApi } from '../../api/invoices.api';
import { AppLayout } from '../../components/layout/AppLayout';
import { AdminStatsResult } from '../../types/invoice';
import { formatDateVi, getVietnamTodayDateString } from '../../utils/appointment';

interface CatalogSummary {
  specialtiesTotal: number;
  specialtiesActive: number;
  doctorsTotal: number;
  doctorsAvailable: number;
  medicinesTotal: number;
  medicinesActive: number;
}

type RangePreset = '7D' | '30D' | '120D';

export function AdminOverviewPage() {
  const todayVn = useMemo(() => getVietnamTodayDateString(0), []);
  const [fromDate, setFromDate] = useState<string>(() => getVietnamTodayDateString(-119));
  const [toDate, setToDate] = useState<string>(() => getVietnamTodayDateString(0));
  const [activePreset, setActivePreset] = useState<RangePreset | 'CUSTOM'>('120D');

  const [stats, setStats] = useState<AdminStatsResult | null>(null);
  const [catalog, setCatalog] = useState<CatalogSummary | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoadingStats(true);
    setError(null);
    try {
      const data = await getAdminStatsApi({ from: fromDate, to: toDate });
      setStats(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải thống kê doanh thu'));
    } finally {
      setLoadingStats(false);
    }
  }, [fromDate, toDate]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  useEffect(() => {
    let active = true;
    const loadCatalog = async () => {
      try {
        const [specAll, specActive, docAll, docAvailable, medAll, medActive] = await Promise.all([
          getAdminSpecialtiesApi({ page: 1, limit: 1 }),
          getAdminSpecialtiesApi({ isActive: 'true', page: 1, limit: 1 }),
          getAdminDoctorsApi({ page: 1, limit: 1 }),
          getAdminDoctorsApi({ isAvailable: 'true', page: 1, limit: 1 }),
          getAdminMedicinesApi({ page: 1, limit: 1 }),
          getAdminMedicinesApi({ isActive: 'true', page: 1, limit: 1 }),
        ]);

        if (!active) return;
        setCatalog({
          specialtiesTotal: specAll.pagination.total,
          specialtiesActive: specActive.pagination.total,
          doctorsTotal: docAll.pagination.total,
          doctorsAvailable: docAvailable.pagination.total,
          medicinesTotal: medAll.pagination.total,
          medicinesActive: medActive.pagination.total,
        });
      } catch {
        // Non-blocking
      }
    };
    void loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  const applyPreset = (preset: RangePreset) => {
    setActivePreset(preset);
    setToDate(todayVn);
    if (preset === '7D') setFromDate(getVietnamTodayDateString(-6));
    else if (preset === '30D') setFromDate(getVietnamTodayDateString(-29));
    else setFromDate(getVietnamTodayDateString(-119));
  };

  const maxDailyRevenue = useMemo(() => {
    if (!stats || stats.daily_revenue.length === 0) return 0;
    return Math.max(...stats.daily_revenue.map((d) => d.revenue));
  }, [stats]);

  const maxSpecialtyTotal = useMemo(() => {
    if (!stats || stats.specialty_breakdown.length === 0) return 0;
    return Math.max(...stats.specialty_breakdown.map((s) => s.total_appointments));
  }, [stats]);

  return (
    <AppLayout
      title="Tổng quan & Doanh thu"
      subtitle="Thống kê doanh thu tiền khám thực thu (PAID), vận hành lịch khám và danh mục phòng khám"
      actions={
        <button type="button" onClick={() => void loadStats()} className="clinic-btn-secondary">
          <RefreshCw className={`w-4 h-4 ${loadingStats ? 'animate-spin' : ''}`} />
          Cập nhật số liệu
        </button>
      }
    >
      <div className="space-y-6">
        {error && (
          <div className="p-4 rounded-lg bg-status-dangerBg border border-red-200 text-sm text-status-dangerText">
            {error}
          </div>
        )}

        {/* Bộ lọc khoảng ngày doanh thu */}
        <section className="clinic-card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: '7D', label: '7 ngày' },
                { id: '30D', label: '30 ngày' },
                { id: '120D', label: '4 tháng gần nhất' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className={`h-9 px-3 rounded-lg text-xs font-medium transition-colors ${
                  activePreset === p.id
                    ? 'bg-primary-light text-primary border border-primary/30'
                    : 'bg-page text-ink-secondary border border-border hover:text-ink'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-ink-muted">Từ</span>
            <input
              type="date"
              value={fromDate}
              max={toDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setActivePreset('CUSTOM');
              }}
              className="clinic-input w-36 h-9 tabular-nums"
              aria-label="Từ ngày"
            />
            <span className="text-ink-muted">đến</span>
            <input
              type="date"
              value={toDate}
              min={fromDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setActivePreset('CUSTOM');
              }}
              className="clinic-input w-36 h-9 tabular-nums"
              aria-label="Đến ngày"
            />
          </div>
        </section>

        {/* 4 KPI Cards Chính */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="clinic-card p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-ink-muted">Doanh thu thực thu (PAID)</p>
              <div className="w-8 h-8 rounded-lg bg-status-confirmedBg text-status-confirmedText flex items-center justify-center shrink-0">
                <Banknote className="w-4 h-4" />
              </div>
            </div>
            <p className="text-xl font-bold text-ink tabular-nums">
              {loadingStats ? (
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              ) : (
                `${(stats?.revenue.total_revenue ?? 0).toLocaleString('vi-VN')}đ`
              )}
            </p>
            <p className="text-[11px] text-ink-secondary tabular-nums">
              {stats
                ? `PayOS: ${stats.revenue.payos_revenue.toLocaleString('vi-VN')}đ · Tiền mặt: ${stats.revenue.cash_revenue.toLocaleString('vi-VN')}đ`
                : '—'}
            </p>
          </div>

          <Link
            to="/admin/invoices"
            className="clinic-card p-5 space-y-2 hover:border-primary/40 transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-ink-muted">Hóa đơn chưa thanh toán</p>
              <div className="w-8 h-8 rounded-lg bg-status-pendingBg text-status-pendingText flex items-center justify-center shrink-0">
                <Receipt className="w-4 h-4" />
              </div>
            </div>
            <p className="text-xl font-bold text-ink tabular-nums">
              {loadingStats ? (
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              ) : (
                `${stats?.unpaid.unpaid_invoices_count ?? 0} hóa đơn`
              )}
            </p>
            <p className="text-[11px] text-ink-secondary tabular-nums">
              Chờ thu: {(stats?.unpaid.unpaid_total_amount ?? 0).toLocaleString('vi-VN')}đ
            </p>
          </Link>

          <Link
            to="/admin/appointments"
            className="clinic-card p-5 space-y-2 hover:border-primary/40 transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-ink-muted">Chờ điều phối (PENDING)</p>
              <div className="w-8 h-8 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
                <CalendarCheck className="w-4 h-4" />
              </div>
            </div>
            <p className="text-xl font-bold text-ink tabular-nums">
              {loadingStats ? (
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              ) : (
                `${stats?.operations.pending_appointments_count ?? 0} ca`
              )}
            </p>
            <p className="text-[11px] text-primary font-medium">Bấm để phân công bác sĩ</p>
          </Link>

          <div className="clinic-card p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-ink-muted">Hoàn thành hôm nay</p>
              <div className="w-8 h-8 rounded-lg bg-status-completedBg text-ink-secondary flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <p className="text-xl font-bold text-ink tabular-nums">
              {loadingStats ? (
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              ) : (
                `${stats?.operations.completed_today_count ?? 0} ca`
              )}
            </p>
            <p className="text-[11px] text-ink-secondary tabular-nums">
              Đang chờ khám hôm nay: {stats?.operations.confirmed_today_count ?? 0} ca
            </p>
          </div>
        </section>

        {/* Biểu đồ Doanh thu theo ngày + Phân bổ theo Chuyên khoa */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 clinic-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" />
                <h2 className="text-sm font-semibold text-ink">
                  Doanh thu tiền khám theo ngày (Chỉ tính hóa đơn PAID)
                </h2>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-primary" />
                  PayOS
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-400" />
                  Tiền mặt
                </span>
              </div>
            </div>

            {loadingStats ? (
              <div className="h-52 flex items-center justify-center text-xs text-ink-muted gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                Đang tổng hợp biểu đồ doanh thu...
              </div>
            ) : !stats || stats.daily_revenue.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-xs text-ink-muted">
                Chưa có hóa đơn PAID nào trong khoảng thời gian {formatDateVi(fromDate)} –{' '}
                {formatDateVi(toDate)}.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="h-52 flex items-end gap-3 overflow-x-auto pb-2 pt-6 px-1">
                  {stats.daily_revenue.map((point) => {
                    const totalPct =
                      maxDailyRevenue > 0 ? Math.max(8, (point.revenue / maxDailyRevenue) * 100) : 0;
                    const payosShare =
                      point.revenue > 0 ? (point.payos_revenue / point.revenue) * 100 : 0;
                    const cashShare = 100 - payosShare;

                    return (
                      <div
                        key={point.date}
                        className="flex-1 min-w-[64px] max-w-[110px] h-full flex flex-col items-center justify-end gap-1.5"
                      >
                        <span className="text-[11px] font-semibold text-ink tabular-nums">
                          {(point.revenue / 1000).toLocaleString('vi-VN')}k
                        </span>
                        <div
                          className="w-full max-w-[44px] rounded-t-md overflow-hidden flex flex-col justify-end bg-page border border-border/60"
                          style={{ height: `${totalPct}%` }}
                          title={`${formatDateVi(point.date)}: ${point.revenue.toLocaleString('vi-VN')}đ (PayOS: ${point.payos_revenue.toLocaleString('vi-VN')}đ · Tiền mặt: ${point.cash_revenue.toLocaleString('vi-VN')}đ)`}
                        >
                          {cashShare > 0 && (
                            <div
                              className="w-full bg-slate-400"
                              style={{ height: `${cashShare}%` }}
                            />
                          )}
                          {payosShare > 0 && (
                            <div
                              className="w-full bg-primary"
                              style={{ height: `${payosShare}%` }}
                            />
                          )}
                        </div>
                        <span className="text-[11px] text-ink-muted tabular-nums whitespace-nowrap">
                          {formatDateVi(point.date).slice(0, 5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-ink-muted tabular-nums">
                  Tổng <strong className="text-ink">{stats.revenue.paid_invoices_count}</strong> hóa
                  đơn đã thanh toán trong kỳ ({formatDateVi(stats.range.from)} –{' '}
                  {formatDateVi(stats.range.to)}).
                </p>
              </div>
            )}
          </div>

          <div className="clinic-card p-5 space-y-4">
            <div className="pb-3 border-b border-border">
              <h2 className="text-sm font-semibold text-ink">Phân bổ theo Chuyên khoa</h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Số ca khám & doanh thu thực thu trong kỳ
              </p>
            </div>

            {loadingStats ? (
              <div className="py-12 flex items-center justify-center">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
              </div>
            ) : !stats || stats.specialty_breakdown.length === 0 ? (
              <p className="text-xs text-ink-muted">Chưa có dữ liệu chuyên khoa.</p>
            ) : (
              <div className="space-y-3">
                {stats.specialty_breakdown.map((sp) => {
                  const barPct =
                    maxSpecialtyTotal > 0 ? (sp.total_appointments / maxSpecialtyTotal) * 100 : 0;
                  return (
                    <div key={sp.specialty_id} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-ink truncate">{sp.specialty_name}</span>
                        <span className="text-ink-secondary tabular-nums shrink-0">
                          {sp.completed_count}/{sp.total_appointments} ca ·{' '}
                          <strong className="text-ink">
                            {sp.paid_revenue.toLocaleString('vi-VN')}đ
                          </strong>
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-page overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${Math.max(sp.total_appointments > 0 ? 6 : 0, barPct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Điều hướng nhanh quản trị danh mục */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-ink">Quản trị danh mục & vận hành</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              to="/admin/specialties"
              className="clinic-card p-4 hover:border-primary/40 transition-colors flex items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
                  <Stethoscope className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">Chuyên khoa</p>
                  <p className="text-xs text-ink-muted tabular-nums">
                    {catalog ? `${catalog.specialtiesActive}/${catalog.specialtiesTotal} hoạt động` : 'Quản lý danh mục'}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-ink-muted group-hover:text-primary" />
            </Link>

            <Link
              to="/admin/doctors"
              className="clinic-card p-4 hover:border-primary/40 transition-colors flex items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">Đội ngũ Bác sĩ</p>
                  <p className="text-xs text-ink-muted tabular-nums">
                    {catalog ? `${catalog.doctorsAvailable}/${catalog.doctorsTotal} sẵn sàng` : 'Quản lý bác sĩ'}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-ink-muted group-hover:text-primary" />
            </Link>

            <Link
              to="/admin/medicines"
              className="clinic-card p-4 hover:border-primary/40 transition-colors flex items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
                  <Pill className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">Thuốc tham khảo</p>
                  <p className="text-xs text-ink-muted tabular-nums">
                    {catalog ? `${catalog.medicinesActive}/${catalog.medicinesTotal} đang dùng` : 'Danh mục thuốc'}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-ink-muted group-hover:text-primary" />
            </Link>
          </div>
        </section>
      </div>
    </AppLayout>
  );
}
