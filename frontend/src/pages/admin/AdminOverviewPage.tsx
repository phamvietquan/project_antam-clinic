import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  Loader2,
  Pill,
  Receipt,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { getAdminAppointmentsApi } from '../../api/appointments.api';
import {
  getAdminDoctorsApi,
  getAdminMedicinesApi,
  getAdminSpecialtiesApi,
} from '../../api/catalog.api';
import { getApiErrorMessage } from '../../api/client';
import { AppLayout } from '../../components/layout/AppLayout';

interface OverviewStats {
  specialtiesTotal: number;
  specialtiesActive: number;
  doctorsTotal: number;
  doctorsAvailable: number;
  medicinesTotal: number;
  medicinesActive: number;
  pendingAppointmentsTotal: number;
}

export function AdminOverviewPage() {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadStats = async () => {
      setLoading(true);
      setError(null);
      try {
        const [
          specAll,
          specActive,
          docAll,
          docAvailable,
          medAll,
          medActive,
          pendingAppts,
        ] = await Promise.all([
          getAdminSpecialtiesApi({ page: 1, limit: 1 }),
          getAdminSpecialtiesApi({ isActive: 'true', page: 1, limit: 1 }),
          getAdminDoctorsApi({ page: 1, limit: 1 }),
          getAdminDoctorsApi({ isAvailable: 'true', page: 1, limit: 1 }),
          getAdminMedicinesApi({ page: 1, limit: 1 }),
          getAdminMedicinesApi({ isActive: 'true', page: 1, limit: 1 }),
          getAdminAppointmentsApi({ status: 'PENDING', page: 1, limit: 1 }),
        ]);

        if (!active) return;
        setStats({
          specialtiesTotal: specAll.pagination.total,
          specialtiesActive: specActive.pagination.total,
          doctorsTotal: docAll.pagination.total,
          doctorsAvailable: docAvailable.pagination.total,
          medicinesTotal: medAll.pagination.total,
          medicinesActive: medActive.pagination.total,
          pendingAppointmentsTotal: pendingAppts.pagination.total,
        });
      } catch (err) {
        if (!active) return;
        setError(getApiErrorMessage(err, 'Không thể tải dữ liệu tổng quan'));
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadStats();
    return () => {
      active = false;
    };
  }, []);

  return (
    <AppLayout
      title="Tổng quan Quản trị"
      subtitle="Quản lý danh mục phòng khám, đội ngũ bác sĩ và vận hành An Tâm Clinic"
    >
      <div className="space-y-6">
        {error && (
          <div className="p-4 rounded-lg bg-status-dangerBg border border-red-200 text-sm text-status-dangerText">
            {error}
          </div>
        )}

        {/* KPI Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="clinic-card p-5 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-ink-muted">Chuyên khoa</p>
              <p className="text-2xl font-semibold text-ink tabular-nums">
                {loading ? <Loader2 className="w-5 h-5 animate-spin text-primary mt-1" /> : stats?.specialtiesTotal ?? 0}
              </p>
              <p className="text-xs text-ink-secondary tabular-nums">
                {stats ? `${stats.specialtiesActive} đang hoạt động` : '—'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
              <Stethoscope className="w-5 h-5" />
            </div>
          </div>

          <div className="clinic-card p-5 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-ink-muted">Đội ngũ Bác sĩ</p>
              <p className="text-2xl font-semibold text-ink tabular-nums">
                {loading ? <Loader2 className="w-5 h-5 animate-spin text-primary mt-1" /> : stats?.doctorsTotal ?? 0}
              </p>
              <p className="text-xs text-ink-secondary tabular-nums">
                {stats ? `${stats.doctorsAvailable} đang sẵn sàng nhận lịch` : '—'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>

          <div className="clinic-card p-5 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-ink-muted">Danh mục thuốc tham khảo</p>
              <p className="text-2xl font-semibold text-ink tabular-nums">
                {loading ? <Loader2 className="w-5 h-5 animate-spin text-primary mt-1" /> : stats?.medicinesTotal ?? 0}
              </p>
              <p className="text-xs text-ink-secondary tabular-nums">
                {stats ? `${stats.medicinesActive} đang sử dụng (không lưu giá/tồn kho)` : '—'}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
              <Pill className="w-5 h-5" />
            </div>
          </div>
        </section>

        {/* Quick Navigation */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-ink">Quản trị danh mục (Tuần 1 — T04)</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link
              to="/admin/specialties"
              className="clinic-card p-5 hover:border-primary/40 transition-colors flex flex-col justify-between gap-4 group"
            >
              <div className="space-y-1.5">
                <div className="w-9 h-9 rounded-lg bg-primary-light text-primary flex items-center justify-center">
                  <Stethoscope className="w-4 h-4" />
                </div>
                <h3 className="text-base font-semibold text-ink">Quản lý Chuyên khoa</h3>
                <p className="text-sm text-ink-secondary">
                  Thêm mới, chỉnh sửa mô tả và bật/tắt trạng thái hoạt động của các chuyên khoa.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary group-hover:text-primary-hover">
                Mở danh sách <ArrowRight className="w-4 h-4" />
              </span>
            </Link>

            <Link
              to="/admin/doctors"
              className="clinic-card p-5 hover:border-primary/40 transition-colors flex flex-col justify-between gap-4 group"
            >
              <div className="space-y-1.5">
                <div className="w-9 h-9 rounded-lg bg-primary-light text-primary flex items-center justify-center">
                  <UserCheck className="w-4 h-4" />
                </div>
                <h3 className="text-base font-semibold text-ink">Quản lý Bác sĩ</h3>
                <p className="text-sm text-ink-secondary">
                  Tạo tài khoản & hồ sơ bác sĩ trong 1 Transaction, phân chuyên khoa và bật/tắt nhận lịch.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary group-hover:text-primary-hover">
                Mở danh sách <ArrowRight className="w-4 h-4" />
              </span>
            </Link>

            <Link
              to="/admin/medicines"
              className="clinic-card p-5 hover:border-primary/40 transition-colors flex flex-col justify-between gap-4 group"
            >
              <div className="space-y-1.5">
                <div className="w-9 h-9 rounded-lg bg-primary-light text-primary flex items-center justify-center">
                  <Pill className="w-4 h-4" />
                </div>
                <h3 className="text-base font-semibold text-ink">Danh mục Thuốc tham khảo</h3>
                <p className="text-sm text-ink-secondary">
                  Quản lý tên thuốc, đơn vị tính và liều dùng gợi ý phục vụ kê Đơn thuốc điện tử.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary group-hover:text-primary-hover">
                Mở danh sách <ArrowRight className="w-4 h-4" />
              </span>
            </Link>
          </div>
        </section>

        {/* Operations & Upcoming modules */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link
            to="/admin/appointments"
            className="clinic-card p-5 hover:border-primary/40 transition-colors flex flex-col justify-between gap-4 group"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-status-pendingBg text-status-pendingText flex items-center justify-center shrink-0">
                <CalendarCheck className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-ink">Điều phối gán Bác sĩ</h3>
                  {stats && stats.pendingAppointmentsTotal > 0 && (
                    <span className="px-2 py-0.5 rounded-lg bg-status-pendingBg text-status-pendingText text-[11px] font-semibold tabular-nums">
                      {stats.pendingAppointmentsTotal} ca chờ gán
                    </span>
                  )}
                </div>
                <p className="text-xs text-ink-secondary">
                  Phân công bác sĩ đúng chuyên khoa và trống giờ cho các lịch hẹn PENDING.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary group-hover:text-primary-hover">
              Mở điều phối lịch khám <ArrowRight className="w-4 h-4" />
            </span>
          </Link>

          <div className="clinic-card p-5 flex items-start gap-3.5 bg-page/50">
            <div className="w-9 h-9 rounded-lg bg-status-completedBg text-ink-muted flex items-center justify-center shrink-0">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-ink">Quản lý Hóa đơn & Doanh thu (Tuần 3 — T11)</h3>
              <p className="text-xs text-ink-secondary mt-1">
                Xác nhận thu tiền mặt tại quầy, theo dõi PayOS và thống kê doanh thu tiền khám.
              </p>
            </div>
          </div>
        </section>
      </div>
    </AppLayout>
  );
}
