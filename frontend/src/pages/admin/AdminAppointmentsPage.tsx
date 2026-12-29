import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  UserCheck,
  UserPlus,
  XCircle,
} from 'lucide-react';
import {
  assignDoctorToAppointmentApi,
  cancelAppointmentApi,
  getAdminAppointmentsApi,
  getAvailableDoctorsForAppointmentApi,
} from '../../api/appointments.api';
import { getAdminSpecialtiesApi } from '../../api/catalog.api';
import { getApiErrorMessage } from '../../api/client';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AppLayout } from '../../components/layout/AppLayout';
import {
  AppointmentItem,
  AppointmentStatus,
  AvailableDoctorOption,
} from '../../types/appointment';
import { PaginationMeta, SpecialtyItem } from '../../types/catalog';
import { formatDateVi, getAppointmentStatusMeta } from '../../utils/appointment';
import { getInitials } from '../../utils/role';

type StatusTab = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'ALL';

const STATUS_TABS: Array<{ value: StatusTab; label: string }> = [
  { value: 'PENDING', label: 'Chờ điều phối' },
  { value: 'CONFIRMED', label: 'Đã xác nhận' },
  { value: 'COMPLETED', label: 'Đã hoàn thành' },
  { value: 'CANCELLED', label: 'Đã hủy' },
  { value: 'ALL', label: 'Tất cả' },
];

export function AdminAppointmentsPage() {
  const [items, setItems] = useState<AppointmentItem[]>([]);
  const [specialties, setSpecialties] = useState<SpecialtyItem[]>([]);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });

  const [statusTab, setStatusTab] = useState<StatusTab>('PENDING');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Assign Doctor Modal
  const [assignTarget, setAssignTarget] = useState<AppointmentItem | null>(null);
  const [availableDoctors, setAvailableDoctors] = useState<AvailableDoctorOption[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [selectedDoctorId, setSelectedDoctorId] = useState<number | null>(null);
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);

  // Admin Cancel Modal
  const [cancelTarget, setCancelTarget] = useState<AppointmentItem | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  useEffect(() => {
    const loadSpecialties = async () => {
      try {
        const res = await getAdminSpecialtiesApi({ page: 1, limit: 100 });
        setSpecialties(res.items);
      } catch {
        // Non-blocking
      }
    };
    void loadSpecialties();
  }, []);

  const fetchPendingCount = useCallback(async () => {
    try {
      const res = await getAdminAppointmentsApi({ status: 'PENDING', page: 1, limit: 1 });
      setPendingCount(res.pagination.total);
    } catch {
      // Non-blocking
    }
  }, []);

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminAppointmentsApi({
        status: statusTab === 'ALL' ? undefined : (statusTab as AppointmentStatus),
        date: dateFilter || undefined,
        specialtyId: specialtyFilter ? Number(specialtyFilter) : undefined,
        search: search.trim() || undefined,
        page,
        limit: 12,
      });
      setItems(data.items);
      setPagination(data.pagination);
      if (statusTab === 'PENDING' && !dateFilter && !specialtyFilter && !search.trim()) {
        setPendingCount(data.pagination.total);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'Không thể tải danh sách lịch hẹn'),
      });
    } finally {
      setLoading(false);
    }
  }, [statusTab, dateFilter, specialtyFilter, search, page]);

  useEffect(() => {
    void fetchPendingCount();
  }, [fetchPendingCount]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchAppointments();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchAppointments]);

  const loadAvailableDoctors = useCallback(async (appointmentId: number) => {
    setLoadingDoctors(true);
    setAssignError(null);
    try {
      const data = await getAvailableDoctorsForAppointmentApi(appointmentId);
      setAvailableDoctors(data.doctors);
      setSelectedDoctorId(data.doctors[0]?.id ?? null);
    } catch (err) {
      setAvailableDoctors([]);
      setSelectedDoctorId(null);
      setAssignError(getApiErrorMessage(err, 'Không thể tải danh sách bác sĩ trống lịch'));
    } finally {
      setLoadingDoctors(false);
    }
  }, []);

  const openAssignModal = (item: AppointmentItem) => {
    setAssignTarget(item);
    setAvailableDoctors([]);
    setSelectedDoctorId(null);
    setAssignError(null);
    void loadAvailableDoctors(item.id);
  };

  const handleConfirmAssign = async () => {
    if (!assignTarget || !selectedDoctorId) return;
    setAssigning(true);
    setAssignError(null);
    try {
      const updated = await assignDoctorToAppointmentApi(assignTarget.id, selectedDoctorId);
      setFeedback({
        type: 'success',
        text: `Đã gán ${updated.doctor_name ?? 'bác sĩ'} cho lịch hẹn #${updated.id} (${formatDateVi(updated.appointment_date)} · ${updated.time_slot}) và chuyển sang trạng thái Đã xác nhận.`,
      });
      setAssignTarget(null);
      await Promise.all([fetchAppointments(), fetchPendingCount()]);
    } catch (err) {
      setAssignError(getApiErrorMessage(err, 'Gán bác sĩ thất bại'));
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        void loadAvailableDoctors(assignTarget.id);
      }
    } finally {
      setAssigning(false);
    }
  };

  const openCancelModal = (item: AppointmentItem) => {
    setCancelTarget(item);
    setCancelReason('');
    setCancelError(null);
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    setCancelError(null);
    try {
      await cancelAppointmentApi(cancelTarget.id, cancelReason.trim() || null);
      setFeedback({
        type: 'success',
        text: `Đã hủy lịch hẹn #${cancelTarget.id} của bệnh nhân ${cancelTarget.patient_name}.`,
      });
      setCancelTarget(null);
      await Promise.all([fetchAppointments(), fetchPendingCount()]);
    } catch (err) {
      setCancelError(getApiErrorMessage(err, 'Không thể hủy lịch hẹn'));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <AppLayout
      title="Điều phối lịch khám"
      subtitle="Phân công bác sĩ đúng chuyên khoa và trống lịch cho các ca PENDING chưa chọn sẵn bác sĩ"
      actions={
        <button
          type="button"
          onClick={() => {
            void fetchAppointments();
            void fetchPendingCount();
          }}
          className="clinic-btn-secondary"
        >
          <RefreshCw className="w-4 h-4" />
          Làm mới
        </button>
      }
    >
      <div className="space-y-4">
        {feedback && (
          <div
            className={`px-4 py-3 rounded-lg border text-sm flex items-center justify-between gap-3 ${
              feedback.type === 'success'
                ? 'bg-status-confirmedBg border-emerald-200 text-status-confirmedText'
                : 'bg-status-dangerBg border-red-200 text-status-dangerText'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs underline opacity-80 hover:opacity-100 whitespace-nowrap"
            >
              Đóng
            </button>
          </div>
        )}

        {/* Status Tabs */}
        <section className="clinic-card p-2 flex items-center gap-1.5 overflow-x-auto">
          {STATUS_TABS.map((tab) => {
            const active = statusTab === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setStatusTab(tab.value);
                  setPage(1);
                }}
                className={`h-9 px-3.5 rounded-lg text-sm font-medium whitespace-nowrap inline-flex items-center gap-2 transition-colors ${
                  active
                    ? 'bg-primary-light text-primary'
                    : 'text-ink-secondary hover:text-ink hover:bg-page'
                }`}
              >
                <span>{tab.label}</span>
                {tab.value === 'PENDING' && pendingCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-lg bg-status-pendingBg text-status-pendingText text-[11px] font-semibold tabular-nums">
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </section>

        {/* Filter Bar */}
        <section className="clinic-card p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm tên, SĐT, email bệnh nhân hoặc bác sĩ..."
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
            className="clinic-input w-full sm:w-44 tabular-nums"
            aria-label="Lọc theo ngày khám"
          />

          <select
            value={specialtyFilter}
            onChange={(e) => {
              setSpecialtyFilter(e.target.value);
              setPage(1);
            }}
            className="clinic-input w-full sm:w-48"
            aria-label="Lọc theo chuyên khoa"
          >
            <option value="">Tất cả chuyên khoa</option>
            {specialties.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          {(dateFilter || specialtyFilter || search) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setDateFilter('');
                setSpecialtyFilter('');
                setPage(1);
              }}
              className="text-xs font-medium text-primary hover:underline px-2"
            >
              Xóa bộ lọc
            </button>
          )}
        </section>

        {/* Table */}
        <section className="clinic-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-page text-xs font-medium text-ink-muted">
                  <th className="py-3 px-4 w-16">Mã</th>
                  <th className="py-3 px-4 min-w-[200px]">Bệnh nhân</th>
                  <th className="py-3 px-4 min-w-[220px]">Chuyên khoa & Triệu chứng</th>
                  <th className="py-3 px-4 whitespace-nowrap">Ngày & Giờ</th>
                  <th className="py-3 px-4 min-w-[180px]">Bác sĩ phụ trách</th>
                  <th className="py-3 px-4 whitespace-nowrap">Trạng thái</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-ink-muted">
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                        Đang tải danh sách lịch hẹn...
                      </span>
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-ink-muted">
                      {statusTab === 'PENDING'
                        ? 'Hiện không có lịch hẹn nào đang chờ điều phối.'
                        : 'Không tìm thấy lịch hẹn nào phù hợp với bộ lọc hiện tại.'}
                    </td>
                  </tr>
                ) : (
                  items.map((item) => {
                    const statusMeta = getAppointmentStatusMeta(item.status);
                    const canAdminCancel = item.status === 'PENDING' || item.status === 'CONFIRMED';

                    return (
                      <tr key={item.id} className="hover:bg-page/60 transition-colors align-top">
                        <td className="py-3.5 px-4 text-ink-muted tabular-nums font-medium">
                          #{item.id}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-ink">{item.patient_name}</p>
                          <p className="text-xs text-ink-muted tabular-nums">
                            {item.patient_phone || item.patient_email}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 space-y-1">
                          <StatusBadge variant="primary" label={item.specialty_name} />
                          <p className="text-xs text-ink-secondary line-clamp-2">{item.symptoms}</p>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="space-y-0.5 tabular-nums">
                            <p className="font-medium text-ink inline-flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-ink-muted" />
                              {formatDateVi(item.appointment_date)}
                            </p>
                            <p className="text-xs font-semibold text-primary inline-flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5" />
                              {item.time_slot}
                            </p>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          {item.doctor_name ? (
                            <span className="text-ink font-medium">{item.doctor_name}</span>
                          ) : (
                            <span className="text-xs font-medium text-status-pendingText">
                              Chưa phân công
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge variant={statusMeta.variant} label={statusMeta.label} />
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            {item.status === 'PENDING' && (
                              <button
                                type="button"
                                onClick={() => openAssignModal(item)}
                                className="h-8 px-3 rounded-lg bg-primary text-white text-xs font-medium hover:bg-primary-hover inline-flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                                Gán bác sĩ
                              </button>
                            )}
                            {canAdminCancel && (
                              <button
                                type="button"
                                onClick={() => openCancelModal(item)}
                                title="Hủy lịch hẹn"
                                className="h-8 px-2.5 rounded-lg border border-border bg-surface text-xs font-medium text-ink-secondary hover:text-status-dangerText hover:border-red-200 hover:bg-status-dangerBg inline-flex items-center gap-1"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Hủy
                              </button>
                            )}
                            {item.has_medical_record && (
                              <Link
                                to={`/appointments/${item.id}/record`}
                                className="h-8 px-2.5 rounded-lg border border-border bg-surface text-xs font-medium text-ink-secondary hover:text-primary hover:border-primary/40 inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                Đơn thuốc
                              </Link>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-4 py-3 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
            <span className="tabular-nums">
              Tổng cộng <strong className="text-ink">{pagination.total}</strong> lịch hẹn · Trang{' '}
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
        </section>
      </div>

      {/* Modal Gán Bác sĩ cho lịch PENDING */}
      <Modal
        open={Boolean(assignTarget)}
        onClose={() => !assigning && setAssignTarget(null)}
        title="Điều phối gán Bác sĩ"
        subtitle={
          assignTarget
            ? `Lịch #${assignTarget.id} · ${assignTarget.patient_name} · ${formatDateVi(assignTarget.appointment_date)} lúc ${assignTarget.time_slot}`
            : undefined
        }
        maxWidthClass="max-w-lg"
      >
        {assignTarget && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-lg bg-page border border-border text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-ink-muted">Chuyên khoa yêu cầu:</span>
                <StatusBadge variant="primary" label={assignTarget.specialty_name} />
              </div>
              <p className="text-ink-secondary">
                <strong className="text-ink">Triệu chứng:</strong> {assignTarget.symptoms}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-medium text-ink">
                  Bác sĩ đúng chuyên khoa & còn trống giờ {assignTarget.time_slot}
                </p>
                <button
                  type="button"
                  disabled={loadingDoctors}
                  onClick={() => void loadAvailableDoctors(assignTarget.id)}
                  className="text-xs text-primary hover:underline inline-flex items-center gap-1"
                >
                  <RefreshCw className={`w-3 h-3 ${loadingDoctors ? 'animate-spin' : ''}`} />
                  Tải lại
                </button>
              </div>

              {loadingDoctors ? (
                <div className="p-6 rounded-lg bg-page border border-border flex items-center justify-center gap-2 text-xs text-ink-muted">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  Đang kiểm tra bác sĩ trống lịch...
                </div>
              ) : availableDoctors.length === 0 ? (
                <div className="p-4 rounded-lg bg-status-pendingBg border border-amber-200 text-xs text-status-pendingText space-y-1">
                  <p className="font-semibold">
                    Không có bác sĩ nào thuộc khoa {assignTarget.specialty_name} còn trống khung giờ{' '}
                    {assignTarget.time_slot} ngày {formatDateVi(assignTarget.appointment_date)}.
                  </p>
                  <p>
                    Bạn có thể liên hệ bệnh nhân để hủy và đặt lại khung giờ khác, hoặc bổ sung thêm
                    bác sĩ cho chuyên khoa này.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                  {availableDoctors.map((doc) => {
                    const selected = selectedDoctorId === doc.id;
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => setSelectedDoctorId(doc.id)}
                        className={`w-full p-3 rounded-lg border text-left transition-colors flex items-start gap-3 ${
                          selected
                            ? 'bg-primary-light border-primary'
                            : 'bg-surface border-border hover:border-slate-300'
                        }`}
                      >
                        <div className="w-9 h-9 rounded-lg bg-surface border border-primary/20 text-primary text-xs font-semibold flex items-center justify-center shrink-0">
                          {getInitials(doc.full_name)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-ink truncate">
                              {doc.full_name}
                            </p>
                            <span className="text-xs text-ink-muted tabular-nums shrink-0">
                              {doc.experience_years} năm KN
                            </span>
                          </div>
                          {doc.bio && (
                            <p className="text-xs text-ink-secondary line-clamp-2 mt-0.5">
                              {doc.bio}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {assignError && (
              <div className="p-3 rounded-lg bg-status-dangerBg border border-red-200 text-xs text-status-dangerText">
                {assignError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                disabled={assigning}
                onClick={() => setAssignTarget(null)}
                className="clinic-btn-secondary"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={assigning || !selectedDoctorId || loadingDoctors}
                onClick={() => void handleConfirmAssign()}
                className="clinic-btn-primary"
              >
                {assigning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Đang xác nhận...
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4" />
                    Xác nhận gán bác sĩ
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Admin Hủy lịch */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => !cancelling && setCancelTarget(null)}
        title="Hủy lịch hẹn (Quản trị)"
        subtitle={
          cancelTarget
            ? `Lịch #${cancelTarget.id} · ${cancelTarget.patient_name} · ${formatDateVi(cancelTarget.appointment_date)} lúc ${cancelTarget.time_slot}`
            : undefined
        }
        maxWidthClass="max-w-md"
      >
        {cancelTarget && (
          <div className="space-y-4">
            <p className="text-sm text-ink-secondary">
              Lịch hẹn sẽ chuyển sang trạng thái <strong>Đã hủy</strong> và khung giờ sẽ được nhả
              ngay lập tức.
            </p>
            <div className="flex flex-col gap-1">
              <label htmlFor="admin-cancel-reason" className="text-[13px] font-medium text-ink">
                Lý do hủy
              </label>
              <textarea
                id="admin-cancel-reason"
                rows={3}
                maxLength={255}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Ví dụ: Hết bác sĩ chuyên khoa trong khung giờ này, đã liên hệ hẹn lại bệnh nhân..."
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>

            {cancelError && <p className="text-xs text-status-dangerText">{cancelError}</p>}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
                className="clinic-btn-secondary"
              >
                Quay lại
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={() => void handleConfirmCancel()}
                className="h-10 px-4 rounded-lg bg-status-dangerText text-white text-sm font-medium inline-flex items-center gap-2 hover:opacity-90 disabled:opacity-50"
              >
                {cancelling && <Loader2 className="w-4 h-4 animate-spin" />}
                Xác nhận hủy
              </button>
            </div>
          </div>
        )}
      </Modal>
    </AppLayout>
  );
}
