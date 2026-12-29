import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Clock,
  Info,
  Loader2,
  Printer,
  Receipt,
  Stethoscope,
} from 'lucide-react';
import { getAppointmentRecordApi } from '../../api/appointments.api';
import { getApiErrorMessage } from '../../api/client';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AppLayout } from '../../components/layout/AppLayout';
import { useAuth } from '../../contexts/AuthContext';
import { AppointmentMedicalRecordResult } from '../../types/examination';
import { formatDateTimeVi, formatDateVi } from '../../utils/appointment';

function getGenderLabel(gender: string | null): string {
  if (gender === 'MALE') return 'Nam';
  if (gender === 'FEMALE') return 'Nữ';
  if (gender === 'OTHER') return 'Khác';
  return 'Chưa cập nhật';
}

function getPaymentMethodLabel(method: 'CASH' | 'PAYOS' | null): string {
  if (method === 'PAYOS') return 'Chuyển khoản QR (PayOS)';
  if (method === 'CASH') return 'Tiền mặt tại quầy';
  return 'Chưa thanh toán';
}

export function PrescriptionRecordPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const appointmentId = Number(id);

  const [data, setData] = useState<AppointmentMedicalRecordResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadRecord = async () => {
      if (!Number.isInteger(appointmentId) || appointmentId <= 0) {
        setError('Mã lịch hẹn không hợp lệ');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const res = await getAppointmentRecordApi(appointmentId);
        if (active) setData(res);
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Không thể tải bệnh án và đơn thuốc điện tử'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadRecord();
    return () => {
      active = false;
    };
  }, [appointmentId]);

  const backLink =
    user?.role === 'DOCTOR'
      ? `/doctor/appointments/${appointmentId}`
      : user?.role === 'ADMIN'
        ? '/admin/appointments'
        : '/patient/appointments';

  const backLabel =
    user?.role === 'DOCTOR'
      ? 'Quay lại phiếu khám'
      : user?.role === 'ADMIN'
        ? 'Quay lại điều phối'
        : 'Quay lại lịch hẹn của tôi';

  const handlePrint = () => {
    window.print();
  };

  return (
    <AppLayout
      title="Đơn thuốc điện tử & Kết quả khám"
      subtitle="Bản điện tử chính thức từ Phòng khám Đa khoa An Tâm Clinic"
      actions={
        <div className="flex items-center gap-2 print:hidden">
          <Link to={backLink} className="clinic-btn-secondary">
            <ArrowLeft className="w-4 h-4" />
            {backLabel}
          </Link>
          {data && (
            <button type="button" onClick={handlePrint} className="clinic-btn-primary">
              <Printer className="w-4 h-4" />
              In đơn thuốc
            </button>
          )}
        </div>
      }
    >
      {loading ? (
        <div className="clinic-card p-12 flex items-center justify-center gap-2 text-sm text-ink-muted">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          Đang tải đơn thuốc điện tử...
        </div>
      ) : error || !data ? (
        <div className="clinic-card p-8 text-center space-y-3">
          <div className="inline-flex items-center gap-2 text-sm text-status-dangerText">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error ?? 'Không tìm thấy bệnh án và đơn thuốc'}</span>
          </div>
          <div>
            <Link to={backLink} className="clinic-btn-secondary">
              <ArrowLeft className="w-4 h-4" />
              {backLabel}
            </Link>
          </div>
        </div>
      ) : (
        <div className="max-w-3xl mx-auto space-y-5 print:max-w-none print:space-y-0">
          {/* Thanh thông tin Hóa đơn tiền khám (ẩn khi in) */}
          {data.invoice && (
            <section className="clinic-card p-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-primary-light text-primary flex items-center justify-center shrink-0">
                  <Receipt className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-ink tabular-nums">
                      Hóa đơn {data.invoice.invoice_code}
                    </p>
                    <StatusBadge
                      variant={data.invoice.payment_status === 'PAID' ? 'confirmed' : 'pending'}
                      label={
                        data.invoice.payment_status === 'PAID'
                          ? 'Đã thanh toán'
                          : 'Chưa thanh toán'
                      }
                    />
                  </div>
                  <p className="text-xs text-ink-secondary tabular-nums">
                    Phí khám:{' '}
                    <strong className="text-ink">
                      {data.invoice.amount.toLocaleString('vi-VN')} VNĐ
                    </strong>{' '}
                    · {getPaymentMethodLabel(data.invoice.payment_method)}
                    {data.invoice.paid_at ? ` (${formatDateTimeVi(data.invoice.paid_at)})` : ''}
                  </p>
                </div>
              </div>

              {data.invoice.payment_status === 'UNPAID' && user?.role === 'PATIENT' && (
                <span className="text-xs text-ink-muted px-3 py-1.5 rounded-lg bg-page border border-border">
                  Thanh toán PayOS mở ở Tuần 3 (T11)
                </span>
              )}
            </section>
          )}

          {/* Tờ Đơn thuốc điện tử chuẩn phiếu y khoa (Vùng in chính) */}
          <article className="bg-surface border border-border rounded-lg p-6 sm:p-8 space-y-6 print:border-0 print:rounded-none print:p-0">
            {/* 1. Header Phòng khám */}
            <header className="pb-5 border-b-2 border-primary/80 flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-primary">
                  <Stethoscope className="w-5 h-5" />
                  <span className="text-base font-bold tracking-tight uppercase">
                    Phòng khám Đa khoa An Tâm Clinic
                  </span>
                </div>
                <p className="text-xs text-ink-secondary">
                  120 Nguyễn Trãi, Thanh Xuân, Hà Nội · Hotline: 1900 6868
                </p>
                <p className="text-xs text-ink-muted">
                  Giờ làm việc: 08:00 – 17:00 (Thứ 2 – Chủ nhật)
                </p>
              </div>

              <div className="text-left sm:text-right text-xs space-y-1 tabular-nums">
                <p className="font-semibold text-ink">
                  Mã bệnh án: #{data.record.id} · Lịch #{data.appointment.id}
                </p>
                <p className="text-ink-secondary inline-flex sm:justify-end items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-primary print:hidden" />
                  Ngày khám: {formatDateVi(data.appointment.appointment_date)} (
                  {data.appointment.time_slot})
                </p>
              </div>
            </header>

            {/* 2. Tiêu đề trung tâm */}
            <div className="text-center space-y-1">
              <h1 className="text-xl font-bold text-ink tracking-tight uppercase">
                Đơn thuốc điện tử & Phiếu kết quả khám
              </h1>
              <p className="text-sm font-medium text-primary">
                Chuyên khoa: {data.appointment.specialty_name}
              </p>
            </div>

            {/* 3. Thông tin Bệnh nhân */}
            <section className="p-4 rounded-lg bg-page border border-border print:bg-white space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                I. Thông tin bệnh nhân
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                <div>
                  <span className="text-ink-muted">Họ và tên: </span>
                  <strong className="text-ink">{data.patient.full_name}</strong>
                </div>
                <div>
                  <span className="text-ink-muted">Giới tính: </span>
                  <span className="text-ink">{getGenderLabel(data.patient.gender)}</span>
                </div>
                <div className="tabular-nums">
                  <span className="text-ink-muted">Ngày sinh: </span>
                  <span className="text-ink">
                    {data.patient.date_of_birth
                      ? formatDateVi(data.patient.date_of_birth)
                      : 'Chưa cập nhật'}
                  </span>
                </div>
                <div className="tabular-nums">
                  <span className="text-ink-muted">Số điện thoại: </span>
                  <span className="text-ink">{data.patient.phone || 'Chưa cập nhật'}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-ink-muted">Địa chỉ: </span>
                  <span className="text-ink">{data.patient.address || 'Chưa cập nhật'}</span>
                </div>
              </div>
            </section>

            {/* 4. Kết luận lâm sàng */}
            <section className="space-y-3 text-sm">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                II. Kết luận khám bệnh
              </h2>

              <div className="space-y-2">
                <div>
                  <span className="text-ink-muted">Triệu chứng ban đầu: </span>
                  <span className="text-ink-secondary">{data.appointment.symptoms}</span>
                </div>
                <div>
                  <span className="text-ink-muted">Chẩn đoán xác định: </span>
                  <strong className="text-ink">{data.record.diagnosis}</strong>
                </div>
                {data.record.notes && (
                  <div>
                    <span className="text-ink-muted">Lời dặn của bác sĩ: </span>
                    <span className="text-ink">{data.record.notes}</span>
                  </div>
                )}
                {data.record.follow_up_date && (
                  <div className="inline-flex items-center gap-1.5 text-primary font-medium tabular-nums">
                    <Clock className="w-3.5 h-3.5 print:hidden" />
                    <span>
                      Hẹn tái khám ngày: {formatDateVi(data.record.follow_up_date)}
                    </span>
                  </div>
                )}
              </div>
            </section>

            {/* 5. Bảng Đơn thuốc (5 cột chuẩn y khoa — KHÔNG có cột giá thuốc) */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  III. Chỉ định thuốc (Đơn thuốc điện tử)
                </h2>
                <span className="text-xs text-ink-muted tabular-nums">
                  Tổng: {data.record.prescriptions.length} khoản thuốc
                </span>
              </div>

              {data.record.prescriptions.length === 0 ? (
                <div className="p-4 rounded-lg bg-page border border-border print:bg-white text-sm text-ink-secondary">
                  Không kê đơn thuốc — Chỉ tư vấn chăm sóc sức khỏe và theo dõi tại nhà theo lời
                  dặn của bác sĩ.
                </div>
              ) : (
                <div className="overflow-x-auto border border-border rounded-lg print:rounded-none">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-border bg-page print:bg-slate-50 text-xs font-semibold text-ink">
                        <th className="py-2.5 px-3 w-12 text-center">STT</th>
                        <th className="py-2.5 px-3 min-w-[180px]">Tên thuốc</th>
                        <th className="py-2.5 px-3 w-16 text-right">SL</th>
                        <th className="py-2.5 px-3 w-20">ĐVT</th>
                        <th className="py-2.5 px-3 min-w-[220px]">Cách dùng / Liều lượng</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.record.prescriptions.map((item, idx) => (
                        <tr key={item.id} className="align-top">
                          <td className="py-3 px-3 text-center text-ink-muted tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-3 font-medium text-ink">{item.medicine_name}</td>
                          <td className="py-3 px-3 text-right font-semibold text-ink tabular-nums">
                            {item.quantity}
                          </td>
                          <td className="py-3 px-3 text-ink-secondary">{item.medicine_unit}</td>
                          <td className="py-3 px-3 text-ink-secondary leading-relaxed">
                            {item.dosage_instruction}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* 6. Lưu ý tự mua thuốc ngoài (Non-Goals SRS) */}
            <section className="p-3.5 rounded-lg bg-primary-light/70 border border-primary/20 print:bg-white print:border-slate-300 text-xs text-ink-secondary flex items-start gap-2.5">
              <Info className="w-4 h-4 text-primary shrink-0 mt-0.5 print:hidden" />
              <p className="leading-relaxed">
                <strong className="text-ink">Lưu ý quan trọng:</strong> Phòng khám Đa khoa An Tâm
                không kinh doanh bán thuốc. Quý khách vui lòng mang đơn thuốc điện tử này (hoặc bản
                in) đến nhà thuốc uy tín bên ngoài để mua đúng loại thuốc và sử dụng theo đúng liều
                lượng bác sĩ đã chỉ định. Nếu có dấu hiệu bất thường, vui lòng tái khám ngay.
              </p>
            </section>

            {/* 7. Chân phiếu & Chữ ký Bác sĩ */}
            <footer className="pt-4 border-t border-border flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6">
              <div className="text-xs text-ink-muted space-y-1 tabular-nums">
                <p>Thời gian lập đơn: {formatDateTimeVi(data.record.created_at)}</p>
                <p>Đơn thuốc được lưu trữ điện tử trên hệ thống An Tâm Clinic.</p>
              </div>

              <div className="text-center min-w-[200px] self-end">
                <p className="text-xs text-ink-muted">Bác sĩ khám bệnh</p>
                <p className="text-[11px] text-ink-muted italic">(Ký và ghi rõ họ tên)</p>
                <div className="h-14" />
                <p className="text-sm font-semibold text-ink">
                  {data.doctor.full_name ?? 'Bác sĩ phụ trách'}
                </p>
                <p className="text-xs text-ink-secondary">{data.doctor.specialty_name}</p>
              </div>
            </footer>
          </article>
        </div>
      )}
    </AppLayout>
  );
}
