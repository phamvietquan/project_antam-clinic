import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  FileText,
  Loader2,
  RefreshCw,
  Search,
} from 'lucide-react';
import { getApiErrorMessage } from '../../api/client';
import {
  getAdminInvoicesApi,
  payInvoiceCashApi,
} from '../../api/invoices.api';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AppLayout } from '../../components/layout/AppLayout';
import { PaginationMeta } from '../../types/catalog';
import {
  InvoiceItem,
  PaymentMethod,
  PaymentStatus,
} from '../../types/invoice';
import { formatDateTimeVi, formatDateVi } from '../../utils/appointment';

type StatusTab = 'UNPAID' | 'PAID' | 'ALL';

const STATUS_TABS: Array<{ value: StatusTab; label: string }> = [
  { value: 'UNPAID', label: 'Chưa thanh toán' },
  { value: 'PAID', label: 'Đã thanh toán' },
  { value: 'ALL', label: 'Tất cả' },
];

export function AdminInvoicesPage() {
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [unpaidCount, setUnpaidCount] = useState<number>(0);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });

  const [statusTab, setStatusTab] = useState<StatusTab>('UNPAID');
  const [methodFilter, setMethodFilter] = useState<'' | PaymentMethod>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Confirm Cash Modal
  const [cashTarget, setCashTarget] = useState<InvoiceItem | null>(null);
  const [payingCash, setPayingCash] = useState(false);
  const [cashError, setCashError] = useState<string | null>(null);

  const fetchUnpaidCount = useCallback(async () => {
    try {
      const res = await getAdminInvoicesApi({ status: 'UNPAID', page: 1, limit: 1 });
      setUnpaidCount(res.pagination.total);
    } catch {
      // Non-blocking
    }
  }, []);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminInvoicesApi({
        status: statusTab === 'ALL' ? undefined : (statusTab as PaymentStatus),
        paymentMethod: methodFilter || undefined,
        search: search.trim() || undefined,
        page,
        limit: 12,
      });
      setItems(data.items);
      setPagination(data.pagination);
      if (statusTab === 'UNPAID' && !methodFilter && !search.trim()) {
        setUnpaidCount(data.pagination.total);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'Không thể tải danh sách hóa đơn'),
      });
    } finally {
      setLoading(false);
    }
  }, [statusTab, methodFilter, search, page]);

  useEffect(() => {
    void fetchUnpaidCount();
  }, [fetchUnpaidCount]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchInvoices();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchInvoices]);

  const handleConfirmCash = async () => {
    if (!cashTarget) return;
    setPayingCash(true);
    setCashError(null);
    try {
      const updated = await payInvoiceCashApi(cashTarget.id);
      setFeedback({
        type: 'success',
        text: `Đã xác nhận thu tiền mặt ${updated.amount.toLocaleString('vi-VN')} VNĐ cho hóa đơn ${updated.invoice_code}.`,
      });
      setCashTarget(null);
      await Promise.all([fetchInvoices(), fetchUnpaidCount()]);
    } catch (err) {
      setCashError(getApiErrorMessage(err, 'Không thể xác nhận thu tiền mặt'));
      await Promise.all([fetchInvoices(), fetchUnpaidCount()]);
    } finally {
      setPayingCash(false);
    }
  };

  return (
    <AppLayout
      title="Quản lý Hóa đơn tiền khám"
      subtitle="Xác nhận thu tiền mặt tại quầy và theo dõi thanh toán trực tuyến qua PayOS"
      actions={
        <button
          type="button"
          onClick={() => {
            void fetchInvoices();
            void fetchUnpaidCount();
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
                {tab.value === 'UNPAID' && unpaidCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-lg bg-status-pendingBg text-status-pendingText text-[11px] font-semibold tabular-nums">
                    {unpaidCount}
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
              placeholder="Tìm mã hóa đơn, tên hoặc SĐT bệnh nhân..."
              className="clinic-input pl-9"
            />
          </div>

          <select
            value={methodFilter}
            onChange={(e) => {
              setMethodFilter(e.target.value as '' | PaymentMethod);
              setPage(1);
            }}
            className="clinic-input w-full sm:w-48"
            aria-label="Lọc theo phương thức thanh toán"
          >
            <option value="">Mọi phương thức</option>
            <option value="PAYOS">PayOS QR</option>
            <option value="CASH">Tiền mặt tại quầy</option>
          </select>
        </section>

        {/* Table */}
        <section className="clinic-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-page text-xs font-medium text-ink-muted">
                  <th className="py-3 px-4 whitespace-nowrap">Mã hóa đơn</th>
                  <th className="py-3 px-4 min-w-[190px]">Bệnh nhân</th>
                  <th className="py-3 px-4 min-w-[180px]">Ca khám</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Số tiền</th>
                  <th className="py-3 px-4 whitespace-nowrap">Phương thức</th>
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
                        Đang tải danh sách hóa đơn...
                      </span>
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-ink-muted">
                      {statusTab === 'UNPAID'
                        ? 'Hiện không có hóa đơn nào chưa thanh toán.'
                        : 'Không tìm thấy hóa đơn nào phù hợp.'}
                    </td>
                  </tr>
                ) : (
                  items.map((inv) => {
                    const isPaid = inv.payment_status === 'PAID';
                    return (
                      <tr key={inv.id} className="hover:bg-page/60 transition-colors align-top">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <p className="font-semibold text-ink tabular-nums">{inv.invoice_code}</p>
                          <p className="text-[11px] text-ink-muted tabular-nums">
                            {isPaid && inv.paid_at
                              ? `TT: ${formatDateTimeVi(inv.paid_at)}`
                              : `Tạo: ${formatDateTimeVi(inv.created_at)}`}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-ink">{inv.patient_name}</p>
                          <p className="text-xs text-ink-muted tabular-nums">
                            {inv.patient_phone || inv.patient_email}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-xs font-medium text-ink">{inv.specialty_name}</p>
                          <p className="text-xs text-ink-muted tabular-nums">
                            {formatDateVi(inv.appointment_date)} · {inv.time_slot}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold text-ink tabular-nums whitespace-nowrap">
                          {inv.amount.toLocaleString('vi-VN')}đ
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {inv.payment_method === 'PAYOS' ? (
                            <StatusBadge variant="primary" label="PayOS QR" />
                          ) : inv.payment_method === 'CASH' ? (
                            <div>
                              <StatusBadge variant="completed" label="Tiền mặt" />
                              {inv.confirmed_by_name && (
                                <p className="text-[11px] text-ink-muted mt-0.5">
                                  Thu: {inv.confirmed_by_name}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-ink-muted">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <StatusBadge
                            variant={isPaid ? 'confirmed' : 'pending'}
                            label={isPaid ? 'Đã thanh toán' : 'Chưa thanh toán'}
                          />
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            {!isPaid && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCashTarget(inv);
                                  setCashError(null);
                                }}
                                className="h-8 px-3 rounded-lg bg-primary text-white text-xs font-medium hover:bg-primary-hover inline-flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <Banknote className="w-3.5 h-3.5" />
                                Thu tiền mặt
                              </button>
                            )}
                            <Link
                              to={`/appointments/${inv.appointment_id}/record`}
                              className="h-8 px-2.5 rounded-lg border border-border bg-surface text-xs font-medium text-ink-secondary hover:text-primary hover:border-primary/40 inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              Đơn thuốc
                            </Link>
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
        </section>
      </div>

      {/* Modal Xác nhận Thu tiền mặt */}
      <Modal
        open={Boolean(cashTarget)}
        onClose={() => !payingCash && setCashTarget(null)}
        title="Xác nhận thu tiền mặt tại quầy"
        subtitle={cashTarget ? `Hóa đơn ${cashTarget.invoice_code}` : undefined}
        maxWidthClass="max-w-md"
      >
        {cashTarget && (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-page border border-border text-sm space-y-2">
              <div className="flex justify-between gap-2">
                <span className="text-ink-muted">Bệnh nhân</span>
                <strong className="text-ink">{cashTarget.patient_name}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-ink-muted">Chuyên khoa</span>
                <span className="text-ink">{cashTarget.specialty_name}</span>
              </div>
              <div className="flex justify-between gap-2 pt-2 border-t border-border">
                <span className="text-ink-muted">Số tiền thu</span>
                <strong className="text-lg text-primary tabular-nums">
                  {cashTarget.amount.toLocaleString('vi-VN')} VNĐ
                </strong>
              </div>
            </div>

            <p className="text-xs text-ink-secondary">
              Sau khi xác nhận, hóa đơn sẽ chuyển sang trạng thái <strong>Đã thanh toán (Tiền mặt)</strong>{' '}
              và được cộng ngay vào báo cáo doanh thu phòng khám.
            </p>

            {cashError && (
              <div className="p-3 rounded-lg bg-status-dangerBg border border-red-200 text-xs text-status-dangerText">
                {cashError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                disabled={payingCash}
                onClick={() => setCashTarget(null)}
                className="clinic-btn-secondary"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={payingCash}
                onClick={() => void handleConfirmCash()}
                className="clinic-btn-primary"
              >
                {payingCash ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Đang xác nhận...
                  </>
                ) : (
                  <>
                    <Banknote className="w-4 h-4" />
                    Xác nhận đã thu tiền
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
