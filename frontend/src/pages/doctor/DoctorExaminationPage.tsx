import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  History,
  Info,
  Loader2,
  Pill,
  Plus,
  Printer,
  Receipt,
  Search,
  Stethoscope,
  Trash2,
  User,
} from 'lucide-react';
import { getApiErrorMessage, getApiFieldErrors } from '../../api/client';
import {
  examineAppointmentApi,
  getDoctorAppointmentDetailApi,
  getDoctorMedicinesApi,
} from '../../api/doctor.api';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AppLayout } from '../../components/layout/AppLayout';
import { MedicineItem } from '../../types/catalog';
import { DoctorAppointmentDetail } from '../../types/examination';
import {
  formatDateVi,
  getAppointmentStatusMeta,
  getVietnamTodayDateString,
} from '../../utils/appointment';

interface DraftPrescriptionRow {
  medicine_id: number;
  medicine_name: string;
  medicine_unit: string;
  quantity: string;
  dosage_instruction: string;
}

const FEE_PRESETS = [150000, 200000, 250000, 300000];

function getGenderLabel(gender: string | null): string {
  if (gender === 'MALE') return 'Nam';
  if (gender === 'FEMALE') return 'Nữ';
  if (gender === 'OTHER') return 'Khác';
  return 'Chưa cập nhật';
}

export function DoctorExaminationPage() {
  const { id } = useParams<{ id: string }>();
  const appointmentId = Number(id);
  const todayVn = useMemo(() => getVietnamTodayDateString(0), []);

  const [detail, setDetail] = useState<DoctorAppointmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Examination form state
  const [diagnosis, setDiagnosis] = useState('');
  const [notes, setNotes] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [examinationFee, setExaminationFee] = useState('200000');
  const [prescriptions, setPrescriptions] = useState<DraftPrescriptionRow[]>([]);

  // Medicine lookup state
  const [medSearch, setMedSearch] = useState('');
  const [medResults, setMedResults] = useState<MedicineItem[]>([]);
  const [loadingMeds, setLoadingMeds] = useState(false);

  // Submit state
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const fetchDetail = useCallback(async () => {
    if (!Number.isInteger(appointmentId) || appointmentId <= 0) {
      setLoadError('Mã lịch hẹn không hợp lệ');
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      const data = await getDoctorAppointmentDetailApi(appointmentId);
      setDetail(data);
    } catch (err) {
      setLoadError(getApiErrorMessage(err, 'Không thể tải thông tin ca khám'));
    } finally {
      setLoading(false);
    }
  }, [appointmentId]);

  useEffect(() => {
    void fetchDetail();
  }, [fetchDetail]);

  // Tải danh mục thuốc tham khảo cho bác sĩ
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoadingMeds(true);
      try {
        const list = await getDoctorMedicinesApi(medSearch.trim() || undefined);
        if (active) setMedResults(list);
      } catch {
        if (active) setMedResults([]);
      } finally {
        if (active) setLoadingMeds(false);
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [medSearch]);

  const handleAddMedicine = (med: MedicineItem) => {
    if (prescriptions.some((row) => row.medicine_id === med.id)) return;
    setPrescriptions((prev) => [
      ...prev,
      {
        medicine_id: med.id,
        medicine_name: med.name,
        medicine_unit: med.unit,
        quantity: '10',
        dosage_instruction: med.default_dosage || 'Uống theo hướng dẫn của bác sĩ',
      },
    ]);
  };

  const handleUpdatePrescription = (
    medicineId: number,
    field: 'quantity' | 'dosage_instruction',
    value: string,
  ) => {
    setPrescriptions((prev) =>
      prev.map((row) => (row.medicine_id === medicineId ? { ...row, [field]: value } : row)),
    );
  };

  const handleRemovePrescription = (medicineId: number) => {
    setPrescriptions((prev) => prev.filter((row) => row.medicine_id !== medicineId));
  };

  const handleSubmitExamination = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);
    setFieldErrors({});

    const nextErrors: Record<string, string> = {};
    if (diagnosis.trim().length < 3) {
      nextErrors.diagnosis = 'Vui lòng nhập chẩn đoán tối thiểu 3 ký tự';
    }
    const parsedFee = Number(examinationFee);
    if (!Number.isInteger(parsedFee) || parsedFee < 0) {
      nextErrors.examination_fee = 'Phí khám phải là số nguyên không âm (VNĐ)';
    }
    if (followUpDate && followUpDate < todayVn) {
      nextErrors.follow_up_date = 'Ngày tái khám không thể ở trong quá khứ';
    }

    const formattedPrescriptions = [];
    for (const row of prescriptions) {
      const qty = Number(row.quantity);
      if (!Number.isInteger(qty) || qty < 1) {
        nextErrors.prescriptions = `Số lượng của "${row.medicine_name}" phải là số nguyên >= 1`;
        break;
      }
      if (row.dosage_instruction.trim().length < 2) {
        nextErrors.prescriptions = `Vui lòng nhập hướng dẫn liều dùng cho "${row.medicine_name}"`;
        break;
      }
      formattedPrescriptions.push({
        medicine_id: row.medicine_id,
        quantity: qty,
        dosage_instruction: row.dosage_instruction.trim(),
      });
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const { detail: updatedDetail, message } = await examineAppointmentApi(appointmentId, {
        diagnosis: diagnosis.trim(),
        notes: notes.trim() || null,
        follow_up_date: followUpDate || null,
        examination_fee: parsedFee,
        prescriptions: formattedPrescriptions,
      });
      setDetail(updatedDetail);
      setSubmitSuccess(message);
    } catch (err) {
      setSubmitError(getApiErrorMessage(err, 'Không thể hoàn tất ca khám'));
      setFieldErrors(getApiFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  };

  const parsedFeePreview = Number(examinationFee);

  return (
    <AppLayout
      title={detail ? `Phiếu khám #${detail.appointment.id}` : 'Chi tiết ca khám'}
      subtitle={
        detail
          ? `${detail.appointment.patient_name} · ${formatDateVi(detail.appointment.appointment_date)} lúc ${detail.appointment.time_slot}`
          : 'Khám bệnh, kê đơn thuốc điện tử và chốt phí khám'
      }
      actions={
        <div className="flex items-center gap-2">
          {detail?.current_record && (
            <Link
              to={`/appointments/${detail.appointment.id}/record`}
              className="clinic-btn-primary"
            >
              <Printer className="w-4 h-4" />
              Xem & In đơn thuốc
            </Link>
          )}
          <Link to="/doctor" className="clinic-btn-secondary">
            <ArrowLeft className="w-4 h-4" />
            Quay lại hàng đợi
          </Link>
        </div>
      }
    >
      {loading ? (
        <div className="clinic-card p-12 flex items-center justify-center gap-2 text-sm text-ink-muted">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          Đang tải hồ sơ ca khám và tiền sử bệnh nhân...
        </div>
      ) : loadError || !detail ? (
        <div className="clinic-card p-8 text-center space-y-3">
          <p className="text-sm text-status-dangerText">
            {loadError ?? 'Không tìm thấy thông tin ca khám'}
          </p>
          <Link to="/doctor" className="clinic-btn-secondary">
            Quay lại hàng đợi khám
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {submitSuccess && (
            <div className="px-4 py-3 rounded-lg bg-status-confirmedBg border border-emerald-200 text-sm text-status-confirmedText flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{submitSuccess}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Cột trái: Thông tin bệnh nhân + Tiền sử bệnh án gốc */}
            <aside className="space-y-4">
              {/* Thông tin bệnh nhân */}
              <section className="clinic-card p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                    <User className="w-4 h-4 text-primary" />
                    Thông tin bệnh nhân
                  </span>
                  <StatusBadge
                    variant={getAppointmentStatusMeta(detail.appointment.status).variant}
                    label={getAppointmentStatusMeta(detail.appointment.status).label}
                  />
                </div>

                <dl className="space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">Họ tên</dt>
                    <dd className="font-semibold text-ink text-right">
                      {detail.appointment.patient_name}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">Giới tính</dt>
                    <dd className="text-ink">{getGenderLabel(detail.appointment.patient_gender)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">Ngày sinh</dt>
                    <dd className="text-ink tabular-nums">
                      {detail.appointment.patient_date_of_birth
                        ? formatDateVi(detail.appointment.patient_date_of_birth)
                        : 'Chưa cập nhật'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">Số điện thoại</dt>
                    <dd className="text-ink tabular-nums">
                      {detail.appointment.patient_phone || 'Chưa cập nhật'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink-muted">Lịch hẹn</dt>
                    <dd className="font-semibold text-primary tabular-nums">
                      {formatDateVi(detail.appointment.appointment_date)} ·{' '}
                      {detail.appointment.time_slot}
                    </dd>
                  </div>
                </dl>

                <div className="p-3 rounded-lg bg-page border border-border text-xs space-y-1">
                  <p className="font-medium text-ink">Triệu chứng bệnh nhân khai báo:</p>
                  <p className="text-ink-secondary leading-relaxed">
                    {detail.appointment.symptoms}
                  </p>
                </div>
              </section>

              {/* Khung chờ AI #2 (Tuần 3 - T14) */}
              <section className="clinic-card p-4 bg-primary-light/50 border-primary/20 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <Stethoscope className="w-3.5 h-3.5" />
                    Tóm tắt tiền sử thông minh (AI #2)
                  </span>
                  <span className="text-[11px] text-ink-muted">Tuần 3 — T14</span>
                </div>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  {detail.patient_history.length === 0
                    ? 'Bệnh nhân khám lần đầu tại phòng khám (0 bệnh án cũ).'
                    : `Có ${detail.patient_history.length} bệnh án cũ trong hệ thống. Khung tóm tắt tự động có Cache DB sẽ kích hoạt ở Tuần 3; bác sĩ xem đầy đủ hồ sơ gốc bên dưới.`}
                </p>
              </section>

              {/* Lịch sử bệnh án gốc thật từ MySQL */}
              <section className="clinic-card p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                    <History className="w-4 h-4 text-primary" />
                    Tiền sử khám cũ
                  </span>
                  <span className="text-xs text-ink-muted tabular-nums">
                    {detail.patient_history.length} lần
                  </span>
                </div>

                {detail.patient_history.length === 0 ? (
                  <p className="text-xs text-ink-muted py-2">
                    Chưa có lịch sử bệnh án trước đây tại An Tâm Clinic.
                  </p>
                ) : (
                  <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                    {detail.patient_history.map((rec) => (
                      <article
                        key={rec.id}
                        className="p-3 rounded-lg bg-page border border-border text-xs space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-ink tabular-nums inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-primary" />
                            {formatDateVi(rec.appointment_date)}
                          </span>
                          <StatusBadge variant="primary" label={rec.specialty_name} />
                        </div>
                        <p className="font-medium text-ink">Chẩn đoán: {rec.diagnosis}</p>
                        {rec.notes && (
                          <p className="text-ink-secondary leading-relaxed">Lời dặn: {rec.notes}</p>
                        )}
                        {rec.prescriptions.length > 0 && (
                          <div className="pt-1.5 border-t border-border/80 space-y-1">
                            <p className="font-medium text-ink-muted">Thuốc đã kê:</p>
                            <ul className="space-y-0.5 text-ink-secondary">
                              {rec.prescriptions.map((p) => (
                                <li key={p.id}>
                                  • {p.medicine_name} ({p.quantity} {p.medicine_unit})
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </aside>

            {/* Cột phải: Form khám (CONFIRMED) hoặc Kết quả đã khám (COMPLETED) */}
            <div className="lg:col-span-2 space-y-5">
              {detail.appointment.status === 'CONFIRMED' ? (
                <form onSubmit={handleSubmitExamination} className="space-y-5" noValidate>
                  {/* 1. Kết luận khám bệnh */}
                  <section className="clinic-card p-5 space-y-4">
                    <div className="flex items-center gap-2 pb-3 border-b border-border">
                      <FileText className="w-4 h-4 text-primary" />
                      <h2 className="text-sm font-semibold text-ink">1. Kết luận khám bệnh</h2>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label htmlFor="exam-diagnosis" className="text-[13px] font-medium text-ink">
                        Chẩn đoán của bác sĩ <span className="text-status-dangerText">*</span>
                      </label>
                      <textarea
                        id="exam-diagnosis"
                        rows={3}
                        value={diagnosis}
                        onChange={(e) => setDiagnosis(e.target.value)}
                        placeholder="Ví dụ: Viêm mũi dị ứng theo mùa mức độ nhẹ..."
                        className={`w-full px-3 py-2.5 rounded-lg bg-surface border text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 ${
                          fieldErrors.diagnosis ? 'border-status-dangerText' : 'border-border'
                        }`}
                      />
                      {fieldErrors.diagnosis && (
                        <span className="text-xs text-status-dangerText">
                          {fieldErrors.diagnosis}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="sm:col-span-2 flex flex-col gap-1">
                        <label htmlFor="exam-notes" className="text-[13px] font-medium text-ink">
                          Lời dặn & chế độ sinh hoạt
                        </label>
                        <textarea
                          id="exam-notes"
                          rows={2}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Hạn chế đồ lạnh, nghỉ ngơi đủ giấc, theo dõi thêm nếu sốt cao..."
                          className="w-full px-3 py-2 rounded-lg bg-surface border border-border text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label htmlFor="exam-followup" className="text-[13px] font-medium text-ink">
                          Ngày hẹn tái khám
                        </label>
                        <input
                          id="exam-followup"
                          type="date"
                          min={todayVn}
                          value={followUpDate}
                          onChange={(e) => setFollowUpDate(e.target.value)}
                          className={`clinic-input tabular-nums ${
                            fieldErrors.follow_up_date ? 'border-status-dangerText' : ''
                          }`}
                        />
                        {fieldErrors.follow_up_date && (
                          <span className="text-xs text-status-dangerText">
                            {fieldErrors.follow_up_date}
                          </span>
                        )}
                      </div>
                    </div>
                  </section>

                  {/* 2. Kê Đơn thuốc điện tử (không giá, không tồn kho) */}
                  <section className="clinic-card p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
                      <div className="flex items-center gap-2">
                        <Pill className="w-4 h-4 text-primary" />
                        <h2 className="text-sm font-semibold text-ink">
                          2. Đơn thuốc điện tử (Tùy chọn)
                        </h2>
                      </div>
                      <span className="text-xs text-ink-muted">
                        Bệnh nhân tự mua tại nhà thuốc ngoài · Không giá / tồn kho
                      </span>
                    </div>

                    {/* Tìm & chọn thuốc từ danh mục tham khảo */}
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={medSearch}
                          onChange={(e) => setMedSearch(e.target.value)}
                          placeholder="Tìm thuốc trong danh mục tham khảo (VD: Paracetamol, Omeprazole)..."
                          className="clinic-input pl-9"
                        />
                      </div>

                      <div className="max-h-40 overflow-y-auto rounded-lg border border-border bg-page divide-y divide-border">
                        {loadingMeds ? (
                          <div className="p-3 text-center text-xs text-ink-muted">
                            <Loader2 className="w-3.5 h-3.5 animate-spin inline mr-1.5 text-primary" />
                            Đang tìm danh mục thuốc...
                          </div>
                        ) : medResults.length === 0 ? (
                          <div className="p-3 text-center text-xs text-ink-muted">
                            Không tìm thấy thuốc phù hợp.
                          </div>
                        ) : (
                          medResults.slice(0, 8).map((med) => {
                            const added = prescriptions.some((p) => p.medicine_id === med.id);
                            return (
                              <div
                                key={med.id}
                                className="px-3 py-2 flex items-center justify-between gap-3 text-xs bg-surface hover:bg-page/80"
                              >
                                <div className="min-w-0">
                                  <p className="font-medium text-ink truncate">
                                    {med.name}{' '}
                                    <span className="text-ink-muted font-normal">({med.unit})</span>
                                  </p>
                                  {med.default_dosage && (
                                    <p className="text-ink-muted truncate">{med.default_dosage}</p>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  disabled={added}
                                  onClick={() => handleAddMedicine(med)}
                                  className="h-7 px-2.5 rounded-lg border border-primary/30 bg-primary-light text-primary font-medium inline-flex items-center gap-1 shrink-0 disabled:opacity-40"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  {added ? 'Đã thêm' : 'Thêm'}
                                </button>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* Danh sách thuốc đã kê */}
                    {prescriptions.length === 0 ? (
                      <p className="text-xs text-ink-muted py-1">
                        Chưa kê thuốc nào (có thể bỏ trống nếu ca khám chỉ cần tư vấn y khoa).
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {prescriptions.map((row, idx) => (
                          <div
                            key={row.medicine_id}
                            className="p-3.5 rounded-lg bg-page border border-border space-y-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-medium text-ink">
                                <span className="text-ink-muted tabular-nums mr-1.5">
                                  {idx + 1}.
                                </span>
                                {row.medicine_name}
                              </p>
                              <button
                                type="button"
                                onClick={() => handleRemovePrescription(row.medicine_id)}
                                className="text-xs text-status-dangerText hover:underline inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Xóa
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                              <div className="flex flex-col gap-1">
                                <label className="text-[11px] font-medium text-ink-muted">
                                  Số lượng ({row.medicine_unit})
                                </label>
                                <input
                                  type="number"
                                  min={1}
                                  max={1000}
                                  value={row.quantity}
                                  onChange={(e) =>
                                    handleUpdatePrescription(
                                      row.medicine_id,
                                      'quantity',
                                      e.target.value,
                                    )
                                  }
                                  className="clinic-input tabular-nums"
                                />
                              </div>
                              <div className="sm:col-span-3 flex flex-col gap-1">
                                <label className="text-[11px] font-medium text-ink-muted">
                                  Hướng dẫn liều dùng
                                </label>
                                <input
                                  type="text"
                                  value={row.dosage_instruction}
                                  onChange={(e) =>
                                    handleUpdatePrescription(
                                      row.medicine_id,
                                      'dosage_instruction',
                                      e.target.value,
                                    )
                                  }
                                  className="clinic-input"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {fieldErrors.prescriptions && (
                      <span className="text-xs text-status-dangerText">
                        {fieldErrors.prescriptions}
                      </span>
                    )}
                  </section>

                  {/* 3. Chốt phí khám thực tế & Sinh hóa đơn UNPAID */}
                  <section className="clinic-card p-5 space-y-4">
                    <div className="flex items-center gap-2 pb-3 border-b border-border">
                      <Receipt className="w-4 h-4 text-primary" />
                      <h2 className="text-sm font-semibold text-ink">
                        3. Chốt phí khám thực tế & Tự sinh hóa đơn
                      </h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                      <div className="flex flex-col gap-1">
                        <label htmlFor="exam-fee" className="text-[13px] font-medium text-ink">
                          Phí khám (VNĐ) <span className="text-status-dangerText">*</span>
                        </label>
                        <input
                          id="exam-fee"
                          type="number"
                          min={0}
                          step={10000}
                          value={examinationFee}
                          onChange={(e) => setExaminationFee(e.target.value)}
                          className={`clinic-input tabular-nums font-semibold ${
                            fieldErrors.examination_fee ? 'border-status-dangerText' : ''
                          }`}
                        />
                        {fieldErrors.examination_fee && (
                          <span className="text-xs text-status-dangerText">
                            {fieldErrors.examination_fee}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {FEE_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setExaminationFee(String(preset))}
                            className={`h-9 px-2.5 rounded-lg border text-xs font-medium tabular-nums transition-colors ${
                              examinationFee === String(preset)
                                ? 'bg-primary-light border-primary text-primary'
                                : 'bg-surface border-border text-ink-secondary hover:bg-page'
                            }`}
                          >
                            {preset.toLocaleString('vi-VN')}đ
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-primary-light border border-primary/20 text-xs text-primary flex items-start gap-2">
                      <Info className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        Khi xác nhận hoàn tất, hệ thống sẽ lưu bệnh án, đơn thuốc điện tử, đổi lịch
                        sang <strong>Hoàn thành</strong> và tự sinh hóa đơn <strong>UNPAID</strong>{' '}
                        trị giá{' '}
                        <strong className="tabular-nums">
                          {Number.isFinite(parsedFeePreview) && parsedFeePreview >= 0
                            ? `${parsedFeePreview.toLocaleString('vi-VN')} VNĐ`
                            : '0 VNĐ'}
                        </strong>{' '}
                        trong cùng 1 giao dịch nguyên tử.
                      </span>
                    </div>

                    {submitError && (
                      <div className="p-3 rounded-lg bg-status-dangerBg border border-red-200 text-xs text-status-dangerText flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{submitError}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
                      <Link to="/doctor" className="clinic-btn-secondary">
                        Để sau
                      </Link>
                      <button type="submit" disabled={submitting} className="clinic-btn-primary">
                        {submitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Đang lưu hồ sơ & sinh hóa đơn...
                          </>
                        ) : (
                          <>
                            <ClipboardCheck className="w-4 h-4" />
                            Hoàn tất khám & Sinh hóa đơn
                          </>
                        )}
                      </button>
                    </div>
                  </section>
                </form>
              ) : (
                /* Chế độ xem lại ca đã khám / đã hủy */
                <div className="space-y-5">
                  {detail.current_record ? (
                    <>
                      <section className="clinic-card p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
                          <h2 className="text-sm font-semibold text-ink inline-flex items-center gap-2">
                            <FileText className="w-4 h-4 text-primary" />
                            Kết quả khám & Chẩn đoán
                          </h2>
                          {detail.appointment.invoice && (
                            <StatusBadge
                              variant={
                                detail.appointment.invoice.payment_status === 'PAID'
                                  ? 'confirmed'
                                  : 'pending'
                              }
                              label={`${detail.appointment.invoice.invoice_code} · ${detail.appointment.invoice.amount.toLocaleString('vi-VN')}đ (${
                                detail.appointment.invoice.payment_status === 'PAID'
                                  ? 'Đã thanh toán'
                                  : 'Chưa thanh toán'
                              })`}
                            />
                          )}
                        </div>

                        <div className="space-y-3 text-sm">
                          <div>
                            <p className="text-xs text-ink-muted">Chẩn đoán</p>
                            <p className="font-medium text-ink mt-0.5">
                              {detail.current_record.diagnosis}
                            </p>
                          </div>
                          {detail.current_record.notes && (
                            <div>
                              <p className="text-xs text-ink-muted">Lời dặn bác sĩ</p>
                              <p className="text-ink-secondary mt-0.5 leading-relaxed">
                                {detail.current_record.notes}
                              </p>
                            </div>
                          )}
                          {detail.current_record.follow_up_date && (
                            <div>
                              <p className="text-xs text-ink-muted">Ngày hẹn tái khám</p>
                              <p className="font-medium text-primary tabular-nums mt-0.5 inline-flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5" />
                                {formatDateVi(detail.current_record.follow_up_date)}
                              </p>
                            </div>
                          )}
                        </div>
                      </section>

                      <section className="clinic-card p-5 space-y-3">
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-border">
                          <h2 className="text-sm font-semibold text-ink inline-flex items-center gap-2">
                            <Pill className="w-4 h-4 text-primary" />
                            Đơn thuốc điện tử đã kê
                          </h2>
                          <span className="text-xs text-ink-muted">
                            (Bệnh nhân tự mua tại nhà thuốc ngoài)
                          </span>
                        </div>

                        {detail.current_record.prescriptions.length === 0 ? (
                          <p className="text-xs text-ink-muted">
                            Ca khám này không kê đơn thuốc (chỉ tư vấn y khoa).
                          </p>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-sm">
                              <thead>
                                <tr className="border-b border-border bg-page text-xs font-medium text-ink-muted">
                                  <th className="py-2.5 px-3 w-12">STT</th>
                                  <th className="py-2.5 px-3">Tên thuốc</th>
                                  <th className="py-2.5 px-3 text-right">SL</th>
                                  <th className="py-2.5 px-3">ĐVT</th>
                                  <th className="py-2.5 px-3">Hướng dẫn sử dụng</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border">
                                {detail.current_record.prescriptions.map((p, idx) => (
                                  <tr key={p.id}>
                                    <td className="py-2.5 px-3 text-ink-muted tabular-nums">
                                      {idx + 1}
                                    </td>
                                    <td className="py-2.5 px-3 font-medium text-ink">
                                      {p.medicine_name}
                                    </td>
                                    <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                                      {p.quantity}
                                    </td>
                                    <td className="py-2.5 px-3 text-ink-secondary">
                                      {p.medicine_unit}
                                    </td>
                                    <td className="py-2.5 px-3 text-ink-secondary">
                                      {p.dosage_instruction}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </section>
                    </>
                  ) : (
                    <div className="clinic-card p-6 text-sm text-ink-muted">
                      Lịch hẹn này đang ở trạng thái{' '}
                      <strong>{getAppointmentStatusMeta(detail.appointment.status).label}</strong>{' '}
                      và không thể thực hiện khám bệnh.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
