import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  Info,
  Loader2,
  QrCode,
  Receipt,
  RefreshCw,
} from 'lucide-react';
import { getApiErrorMessage } from '../../api/client';
import {
  createPayosLinkApi,
  getInvoiceDetailApi,
  getMyInvoicesApi,
} from '../../api/invoices.api';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AppLayout } from '../../components/layout/AppLayout';
import { PaginationMeta } from '../../types/catalog';
import { InvoiceItem, PaymentStatus, PayosLinkResult } from '../../types/invoice';
import { formatDateTimeVi, formatDateVi } from '../../utils/appointment';

type StatusFilter = 'ALL' | PaymentStatus;

const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'UNPAID', label: 'Chưa thanh toán' },
  { value: 'PAID', label: 'Đã thanh toán' },
];

export function PatientInvoicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const paymentParam = searchParams.get('payment');

  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(
    paymentParam === 'success'
      ? {
          type: 'success',
          text: 'Cảm ơn bạn đã thanh toán qua PayOS. Hệ thống đang cập nhật trạng thái hóa đơn từ Webhook.',
        }
      : paymentParam === 'cancelled'
        ? {
            type: 'info',
            text: 'Bạn đã hủy giao dịch trên cổng PayOS. Hóa đơn vẫn giữ trạng thái chưa thanh toán.',
          }
        : null,
  );

  // PayOS QR Modal state
  const [payosLoadingId, setPayosLoadingId] = useState<number | null>(null);
  const [activePayos, setActivePayos] = useState<PayosLinkResult | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);

  useEffect(() => {
    if (paymentParam) {
      const next = new URLSearchParams(searchParams);
      next.delete('payment');
      setSearchParams(next, { replace: true });
    }
  }, [paymentParam, searchParams, setSearchParams]);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getMyInvoicesApi({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        page,
        limit: 10,
      });
      setItems(data.items);
      setPagination(data.pagination);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'Không thể tải danh sách hóa đơn tiền khám'),
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    void fetchInvoices();
  }, [fetchInvoices]);

  const handleOpenPayos = async (invoice: InvoiceItem) => {
    setFeedback(null);
    setPayosLoadingId(invoice.id);
    try {
      const result = await createPayosLinkApi(invoice.id);
      setActivePayos(result);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'Không thể khởi tạo mã QR thanh toán PayOS'),
      });
      await fetchInvoices();
    } finally {
      setPayosLoadingId(null);
    }
  };

  const handleCheckPaymentStatus = async () => {
    if (!activePayos) return;
    setCheckingStatus(true);
    try {
      const latest = await getInvoiceDetailApi(activePayos.invoice.id);
      if (latest.payment_status === 'PAID') {
        setActivePayos(null);
        setFeedback({
          type: 'success',
          text: `Hóa đơn ${latest.invoice_code} đã được xác nhận thanh toán thành công!`,
        });
        await fetchInvoices();
      } else {
        setFeedback({
          type: 'info',
          text: `Hóa đơn ${latest.invoice_code} hiện vẫn chưa ghi nhận thanh toán. Nếu bạn vừa chuyển khoản, vui lòng đợi vài giây rồi kiểm tra lại.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'Không thể kiểm tra trạng thái hóa đơn'),
      });
    } finally {
      setCheckingStatus(false);
    }
  };

  return (
    <AppLayout
      title="Hóa đơn tiền khám"
      subtitle="Thanh toán phí khám trực tuyến qua VietQR (PayOS) hoặc tiền mặt tại quầy phòng khám"
      actions={
        <button
          type="button"
          onClick={() => void fetchInvoices()}
          className="clinic-btn-secondary"
        >
          <RefreshCw className="w-4 h-4" />
          Làm mới
        </button>
      }
    >
      <div className="space-y-5">
        {feedback && (
          <div
            className={`px-4 py-3 rounded-lg border text-sm flex items-center justify-between gap-3 ${
              feedback.type === 'success'
                ? 'bg-status-confirmedBg border-emerald-200 text-status-confirmedText'
                : feedback.type === 'info'
                  ? 'bg-primary-light border-primary/20 text-primary'
                  : 'bg-status-dangerBg border-red-200 text-status-dangerText'
            }`}
          >
            <div className="flex items-center gap-2">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : feedback.type === 'info' ? (
                <Info className="w-4 h-4 shrink-0" />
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

        {/* Invoice List */}
        {loading ? (
          <div className="clinic-card p-12 flex items-center justify-center gap-2 text-sm text-ink-muted">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            Đang tải hóa đơn tiền khám...
          </div>
        ) : items.length === 0 ? (
          <div className="clinic-card p-12 text-center space-y-2">
            <Receipt className="w-8 h-8 text-ink-muted mx-auto" />
            <p className="text-sm text-ink-muted">Bạn chưa có hóa đơn nào trong mục này.</p>
            <p className="text-xs text-ink-muted">
              Hóa đơn tiền khám sẽ tự động được tạo ngay sau khi bác sĩ hoàn tất buổi khám.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {items.map((inv) => {
              const isPaid = inv.payment_status === 'PAID';
              const isLoadingPayos = payosLoadingId === inv.id;

              return (
                <article key={inv.id} className="clinic-card p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-ink tabular-nums">
                          {inv.invoice_code}
                        </span>
                        <StatusBadge
                          variant={isPaid ? 'confirmed' : 'pending'}
                          label={isPaid ? 'Đã thanh toán' : 'Chưa thanh toán'}
                        />
                        {inv.payment_method && (
                          <StatusBadge
                            variant="primary"
                            label={inv.payment_method === 'PAYOS' ? 'PayOS QR' : 'Tiền mặt'}
                          />
                        )}
                      </div>
                      <p className="text-xs text-ink-secondary">
                        Chuyên khoa <strong>{inv.specialty_name}</strong>
                        {inv.doctor_name ? ` · ${inv.doctor_name}` : ''}
                      </p>
                      <p className="text-xs text-ink-muted inline-flex items-center gap-1.5 tabular-nums">
                        <Calendar className="w-3.5 h-3.5" />
                        Buổi khám: {formatDateVi(inv.appointment_date)} lúc {inv.time_slot}
                      </p>
                    </div>

                    <div className="text-left sm:text-right space-y-1">
                      <p className="text-xs text-ink-muted">Tổng phí khám</p>
                      <p className="text-xl font-bold text-primary tabular-nums">
                        {inv.amount.toLocaleString('vi-VN')} VNĐ
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-ink-muted tabular-nums">
                      {isPaid && inv.paid_at
                        ? `Thanh toán lúc: ${formatDateTimeVi(inv.paid_at)}`
                        : `Phát hành lúc: ${formatDateTimeVi(inv.created_at)}`}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/appointments/${inv.appointment_id}/record`}
                        className="h-9 px-3 rounded-lg border border-border bg-surface text-xs font-medium text-ink-secondary hover:text-primary hover:border-primary/40 inline-flex items-center gap-1.5 transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Xem đơn thuốc
                      </Link>

                      {!isPaid && inv.amount > 0 && (
                        <button
                          type="button"
                          disabled={isLoadingPayos}
                          onClick={() => void handleOpenPayos(inv)}
                          className="h-9 px-3.5 rounded-lg bg-primary text-white text-xs font-medium hover:bg-primary-hover inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors"
                        >
                          {isLoadingPayos ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              Đang tạo mã QR...
                            </>
                          ) : (
                            <>
                              <QrCode className="w-3.5 h-3.5" />
                              Thanh toán PayOS (QR)
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}

            {pagination.totalPages > 1 && (
              <div className="clinic-card px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
                <span className="tabular-nums">
                  Tổng cộng <strong className="text-ink">{pagination.total}</strong> hóa đơn · Trang{' '}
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

      {/* Modal Thanh toán VietQR PayOS */}
      <Modal
        open={Boolean(activePayos)}
        onClose={() => !checkingStatus && setActivePayos(null)}
        title="Thanh toán tiền khám qua PayOS"
        subtitle={
          activePayos
            ? `Hóa đơn ${activePayos.invoice.invoice_code} · Mã giao dịch #${activePayos.order_code}`
            : undefined
        }
        maxWidthClass="max-w-md"
      >
        {activePayos && (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-page border border-border flex flex-col items-center gap-3 text-center">
              <div className="p-3 bg-white rounded-lg border border-border">
                <QRCodeSVG value={activePayos.qr_code} size={200} level="M" includeMargin />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs text-ink-muted">Số tiền cần thanh toán</p>
                <p className="text-xl font-bold text-primary tabular-nums">
                  {activePayos.invoice.amount.toLocaleString('vi-VN')} VNĐ
                </p>
                <p className="text-xs text-ink-secondary">
                  Nội dung: <strong className="tabular-nums">{activePayos.invoice.invoice_code}</strong>
                </p>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-primary-light border border-primary/20 text-xs text-primary flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Quét mã VietQR bằng ứng dụng ngân hàng bất kỳ hoặc mở trang thanh toán PayOS. Trạng
                thái hóa đơn sẽ tự động cập nhật sang <strong>Đã thanh toán</strong> qua Webhook.
              </span>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <a
                href={activePayos.checkout_url}
                target="_blank"
                rel="noreferrer"
                className="clinic-btn-primary w-full"
              >
                <ExternalLink className="w-4 h-4" />
                Mở trang thanh toán PayOS
              </a>

              <button
                type="button"
                disabled={checkingStatus}
                onClick={() => void handleCheckPaymentStatus()}
                className="clinic-btn-secondary w-full"
              >
                {checkingStatus ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Đang kiểm tra trạng thái...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    Tôi đã chuyển khoản — Kiểm tra trạng thái
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </AppLayout>
  );
}
