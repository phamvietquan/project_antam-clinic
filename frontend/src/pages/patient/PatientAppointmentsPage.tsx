import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  Receipt,
  Stethoscope,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  cancelAppointmentApi,
  getMyAppointmentsApi,
} from '../../api/appointments.api';
import { getApiErrorMessage } from '../../api/client';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AppLayout } from '../../components/layout/AppLayout';
import { AppointmentItem, AppointmentStatus } from '../../types/appointment';
import { PaginationMeta } from '../../types/catalog';
import {
  formatDateTimeVi,
  formatDateVi,
  getAppointmentStatusMeta,
} from '../../utils/appointment';

type StatusFilter = 'ALL' | AppointmentStatus;

const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'PENDING', label: 'Chờ điều phối' },
  { value: 'CONFIRMED', label: 'Đã xác nhận' },
  { value: 'COMPLETED', label: 'Đã hoàn thành' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

export function PatientAppointmentsPage() {
  const location = useLocation();
  const navState = location.state as { bookingSuccess?: string; highlightId?: number } | null;

  const [items, setItems] = useState<AppointmentItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    navState?.bookingSuccess ? { type: 'success', text: navState.bookingSuccess } : null,
  );

  // Cancel modal state
  const [cancelTarget, setCancelTarget] = useState<AppointmentItem | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getMyAppointmentsApi({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        page,
        limit: 10,
      });
      setItems(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'Không thể tải danh sách lịch hẹn của bạn'),
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    void fetchAppointments();
  }, [fetchAppointments]);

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
        text: `Đã hủy lịch hẹn #${cancelTarget.id} (${formatDateVi(cancelTarget.appointment_date)} · ${cancelTarget.time_slot}). Khung giờ đã được nhả tự động.`,
      });
      setCancelTarget(null);
      await fetchAppointments();
    } catch (err) {
      setCancelError(getApiErrorMessage(err, 'Không thể hủy lịch hẹn'));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <AppLayout
      title="Lịch hẹn của tôi"
      subtitle="Theo dõi trạng thái lịch khám, bác sĩ phụ trách và hủy lịch trước giờ khám tối thiểu 2 tiếng"
      actions={
        <Link to="/patient/booking" className="clinic-btn-primary">
          <CalendarPlus className="w-4 h-4" />
          Đặt lịch khám mới
        </Link>
      }
    >
      <div className="space-y-5">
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

        {/* Filter Tabs */}
        <section className="clinic-card p-2 flex items-center gap-1.5 overflow-x-auto">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value);
                  setPage(1);
                }}
                className={`h-9 px-3.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-primary-light text-primary'
                    : 'text-ink-secondary hover:text-ink hover:bg-page'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </section>

        {/* Appointments List */}
        {loading ? (
          <div className="clinic-card p-12 flex items-center justify-center gap-2 text-sm text-ink-muted">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            Đang tải lịch hẹn của bạn...
          </div>
        ) : items.length === 0 ? (
          <div className="clinic-card p-12 text-center space-y-3">
            <p className="text-sm text-ink-muted">
              Chưa có lịch hẹn nào trong mục này.
            </p>
            <Link to="/patient/booking" className="clinic-btn-primary">
              <CalendarPlus className="w-4 h-4" />
              Đặt lịch khám ngay
            </Link>
          </div>
        ) : (
          <div className="space-y-3.5">
            {items.map((item) => {
              const statusMeta = getAppointmentStatusMeta(item.status);
              const isCancellableStatus = item.status === 'PENDING' || item.status === 'CONFIRMED';
              const isHighlighted = navState?.highlightId === item.id;

              return (
                <article
                  key={item.id}
                  className={`clinic-card p-5 space-y-4 ${
                    isHighlighted ? 'border-primary/60 ring-1 ring-primary/20' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-medium text-ink-muted tabular-nums">
                          Mã lịch #{item.id}
                        </span>
                        <StatusBadge variant={statusMeta.variant} label={statusMeta.label} />
                        {item.invoice && (
                          <StatusBadge
                            variant={item.invoice.payment_status === 'PAID' ? 'confirmed' : 'pending'}
                            label={
                              item.invoice.payment_status === 'PAID'
                                ? `Đã thanh toán · ${item.invoice.amount.toLocaleString('vi-VN')}đ`
                                : `Chưa thanh toán · ${item.invoice.amount.toLocaleString('vi-VN')}đ`
                            }
                          />
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink">
                        <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums">
                          <Calendar className="w-4 h-4 text-primary" />
                          {formatDateVi(item.appointment_date)}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-semibold text-primary tabular-nums">
                          <Clock className="w-4 h-4" />
                          {item.time_slot}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {isCancellableStatus && item.can_cancel && (
                        <button
                          type="button"
                          onClick={() => openCancelModal(item)}
                          className="h-9 px-3 rounded-lg border border-red-200 bg-status-dangerBg text-status-dangerText text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Hủy lịch
                        </button>
                      )}
                      {isCancellableStatus && !item.can_cancel && (
                        <span className="text-xs text-ink-muted px-2.5 py-1.5 rounded-lg bg-page border border-border">
                          Không thể hủy (&lt; 2 tiếng)
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm pt-3 border-t border-border">
                    <div className="space-y-1">
                      <p className="text-xs text-ink-muted inline-flex items-center gap-1.5">
                        <Stethoscope className="w-3.5 h-3.5" />
                        Chuyên khoa
                      </p>
                      <p className="font-medium text-ink">{item.specialty_name}</p>
                    </div>

                    <div className="space-y-1">
                      <p className="text-xs text-ink-muted inline-flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5" />
                        Bác sĩ phụ trách
                      </p>
                      {item.doctor_name ? (
                        <p className="font-medium text-ink">
                          {item.doctor_name}
                          {item.doctor_experience_years !== null && (
                            <span className="text-xs text-ink-muted font-normal ml-1.5 tabular-nums">
                              ({item.doctor_experience_years} năm KN)
                            </span>
                          )}
                        </p>
                      ) : (
                        <p className="text-xs font-medium text-status-pendingText">
                          Đang chờ phòng khám điều phối bác sĩ phù hợp
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-page border border-border text-xs text-ink-secondary space-y-1">
                    <p className="font-medium text-ink">Triệu chứng / Lý do khám:</p>
                    <p className="leading-relaxed">{item.symptoms}</p>
                  </div>

                  {item.status === 'CANCELLED' && item.cancel_reason && (
                    <div className="p-3 rounded-lg bg-status-dangerBg/60 border border-red-200/70 text-xs text-status-dangerText">
                      <strong>Lý do hủy:</strong> {item.cancel_reason}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted pt-1">
                    <span className="tabular-nums">
                      Đặt lúc: {formatDateTimeVi(item.created_at)}
                    </span>
                    <div className="flex flex-wrap items-center gap-3">
                      {item.has_medical_record && (
                        <Link
                          to={`/appointments/${item.id}/record`}
                          className="h-8 px-3 rounded-lg bg-primary-light border border-primary/30 text-primary text-xs font-medium hover:bg-primary hover:text-white inline-flex items-center gap-1.5 transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Xem & In đơn thuốc
                        </Link>
                      )}
                      {item.invoice && (
                        <Link
                          to="/patient/invoices"
                          className="h-8 px-3 rounded-lg border border-border bg-surface text-xs font-medium text-ink-secondary hover:text-primary hover:border-primary/40 inline-flex items-center gap-1.5 tabular-nums transition-colors"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          {item.invoice.payment_status === 'UNPAID'
                            ? `Thanh toán ${item.invoice.invoice_code}`
                            : item.invoice.invoice_code}
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="clinic-card px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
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
            )}
          </div>
        )}
      </div>

      {/* Modal Xác nhận Hủy lịch */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => !cancelling && setCancelTarget(null)}
        title="Xác nhận hủy lịch hẹn"
        subtitle={
          cancelTarget
            ? `Lịch #${cancelTarget.id} · ${formatDateVi(cancelTarget.appointment_date)} lúc ${cancelTarget.time_slot}`
            : undefined
        }
        maxWidthClass="max-w-md"
      >
        {cancelTarget && (
          <div className="space-y-4">
            <p className="text-sm text-ink-secondary">
              Sau khi hủy, khung giờ{' '}
              <strong className="text-ink tabular-nums">{cancelTarget.time_slot}</strong> ngày{' '}
              <strong className="text-ink tabular-nums">
                {formatDateVi(cancelTarget.appointment_date)}
              </strong>{' '}
              sẽ được nhả ngay cho các bệnh nhân khác đặt.
            </p>

            <div className="flex flex-col gap-1">
              <label htmlFor="cancel-reason" className="text-[13px] font-medium text-ink">
                Lý do hủy (không bắt buộc)
              </label>
              <textarea
                id="cancel-reason"
                rows={3}
                maxLength={255}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Ví dụ: Bận công tác đột xuất, muốn dời sang ngày khác..."
                className="w-full px-3 py-2 rounded-lg bg-surface border border-border text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </div>

            {cancelError && (
              <p className="text-xs text-status-dangerText">{cancelError}</p>
            )}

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
                Xác nhận hủy lịch
              </button>
            </div>
          </div>
        )}
      </Modal>
    </AppLayout>
  );
}
