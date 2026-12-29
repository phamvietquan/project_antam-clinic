import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import {
  AlertCircle,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  RefreshCw,
  Stethoscope,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  createAppointmentApi,
  getDoctorAvailableSlotsApi,
} from '../../api/appointments.api';
import { getPublicDoctorsApi, getPublicSpecialtiesApi } from '../../api/catalog.api';
import { getApiErrorMessage, getApiFieldErrors } from '../../api/client';
import { StatusBadge } from '../../components/common/StatusBadge';
import { AppLayout } from '../../components/layout/AppLayout';
import { useAuth } from '../../contexts/AuthContext';
import {
  CLINIC_TIME_SLOTS,
  ClinicTimeSlot,
  DoctorAvailableSlotsResult,
} from '../../types/appointment';
import { PublicDoctorItem, SpecialtyItem } from '../../types/catalog';
import {
  formatDateVi,
  getVietnamTodayDateString,
  isSlotPastInVietnam,
} from '../../utils/appointment';
import { getInitials } from '../../utils/role';

type BookingMode = 'SPECIFIC_DOCTOR' | 'CLINIC_ASSIGN';

const MORNING_SLOTS: readonly ClinicTimeSlot[] = ['08:00', '09:00', '10:00', '11:00'];
const AFTERNOON_SLOTS: readonly ClinicTimeSlot[] = ['14:00', '15:00', '16:00'];

function parseValidSlot(raw: string | null): ClinicTimeSlot | '' {
  if (!raw) return '';
  return (CLINIC_TIME_SLOTS as readonly string[]).includes(raw) ? (raw as ClinicTimeSlot) : '';
}

function getDefaultBookingDate(paramDate: string | null): string {
  const today = getVietnamTodayDateString(0);
  if (paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate) && paramDate >= today) {
    return paramDate;
  }
  // Nếu đã qua khung giờ cuối (16:00) hôm nay, mặc định gợi ý ngày mai để có khung giờ trống ngay
  if (isSlotPastInVietnam(today, '16:00')) {
    return getVietnamTodayDateString(1);
  }
  return today;
}

export function PatientBookingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Đọc sẵn query params (phục vụ nút đặt lịch từ danh sách BS và nối từ Trợ lý AI #1 ở Tuần 3)
  const initialSpecialtyParam = searchParams.get('specialtyId') ?? '';
  const initialDoctorParam = searchParams.get('doctorId') ?? '';
  const initialDateParam = searchParams.get('date');
  const initialSlotParam = parseValidSlot(
    searchParams.get('slot') ?? searchParams.get('timeSlot'),
  );
  const initialSymptomsParam = searchParams.get('symptoms') ?? '';

  const todayVn = useMemo(() => getVietnamTodayDateString(0), []);

  const [bookingMode, setBookingMode] = useState<BookingMode>(
    initialDoctorParam ? 'SPECIFIC_DOCTOR' : 'SPECIFIC_DOCTOR',
  );
  const [specialties, setSpecialties] = useState<SpecialtyItem[]>([]);
  const [doctors, setDoctors] = useState<PublicDoctorItem[]>([]);
  const [loadingSpecialties, setLoadingSpecialties] = useState(true);
  const [loadingDoctors, setLoadingDoctors] = useState(false);

  const [specialtyId, setSpecialtyId] = useState<string>(initialSpecialtyParam);
  const [doctorId, setDoctorId] = useState<string>(initialDoctorParam);
  const [appointmentDate, setAppointmentDate] = useState<string>(() =>
    getDefaultBookingDate(initialDateParam),
  );
  const [selectedSlot, setSelectedSlot] = useState<ClinicTimeSlot | ''>(initialSlotParam);
  const [symptoms, setSymptoms] = useState<string>(initialSymptomsParam);

  const [slotData, setSlotData] = useState<DoctorAvailableSlotsResult | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotError, setSlotError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Tải danh sách chuyên khoa đang hoạt động
  useEffect(() => {
    let active = true;
    const loadSpecialties = async () => {
      setLoadingSpecialties(true);
      try {
        const list = await getPublicSpecialtiesApi();
        if (!active) return;
        setSpecialties(list);
        if (!initialSpecialtyParam && !initialDoctorParam && list.length > 0) {
          setSpecialtyId(String(list[0].id));
        }
      } catch (err) {
        if (!active) return;
        setSubmitError(getApiErrorMessage(err, 'Không thể tải danh sách chuyên khoa'));
      } finally {
        if (active) setLoadingSpecialties(false);
      }
    };
    void loadSpecialties();
    return () => {
      active = false;
    };
  }, [initialSpecialtyParam, initialDoctorParam]);

  // Tải danh sách bác sĩ theo chuyên khoa (hoặc tất cả nếu chỉ có doctorId trong URL)
  useEffect(() => {
    let active = true;
    const loadDoctors = async () => {
      if (!specialtyId && !initialDoctorParam) {
        setDoctors([]);
        return;
      }
      setLoadingDoctors(true);
      try {
        const res = await getPublicDoctorsApi({
          specialtyId: specialtyId ? Number(specialtyId) : undefined,
          page: 1,
          limit: 50,
        });
        if (!active) return;
        setDoctors(res.items);

        // Nếu URL chỉ có doctorId mà thiếu specialtyId -> tự suy ra specialtyId
        if (!specialtyId && initialDoctorParam) {
          const matched = res.items.find((d) => String(d.id) === initialDoctorParam);
          if (matched) {
            setSpecialtyId(String(matched.specialty_id));
          }
        }
      } catch {
        if (active) setDoctors([]);
      } finally {
        if (active) setLoadingDoctors(false);
      }
    };
    void loadDoctors();
    return () => {
      active = false;
    };
  }, [specialtyId, initialDoctorParam]);

  // Tải khung giờ trống thật của bác sĩ khi ở nhánh A
  const fetchAvailableSlots = useCallback(async (targetDoctorId: number, targetDate: string) => {
    setLoadingSlots(true);
    setSlotError(null);
    try {
      const data = await getDoctorAvailableSlotsApi(targetDoctorId, targetDate);
      setSlotData(data);
      setSelectedSlot((prev) => {
        if (!prev) return '';
        return data.available_slots.includes(prev) ? prev : '';
      });
    } catch (err) {
      setSlotData(null);
      setSlotError(getApiErrorMessage(err, 'Không thể tải khung giờ trống của bác sĩ'));
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    if (bookingMode !== 'SPECIFIC_DOCTOR' || !doctorId || !appointmentDate) {
      setSlotData(null);
      setSlotError(null);
      return;
    }
    void fetchAvailableSlots(Number(doctorId), appointmentDate);
  }, [bookingMode, doctorId, appointmentDate, fetchAvailableSlots]);

  // Nếu ở nhánh B (để phòng khám sắp xếp) và slot đang chọn đã qua giờ hôm nay -> bỏ chọn
  useEffect(() => {
    if (bookingMode === 'CLINIC_ASSIGN' && selectedSlot) {
      if (isSlotPastInVietnam(appointmentDate, selectedSlot)) {
        setSelectedSlot('');
      }
    }
  }, [bookingMode, appointmentDate, selectedSlot]);

  const selectedSpecialty = useMemo(
    () => specialties.find((s) => String(s.id) === specialtyId) ?? null,
    [specialties, specialtyId],
  );

  const selectedDoctor = useMemo(
    () => doctors.find((d) => String(d.id) === doctorId) ?? null,
    [doctors, doctorId],
  );

  const handleSpecialtyChange = (nextSpecialtyId: string) => {
    setSpecialtyId(nextSpecialtyId);
    setDoctorId('');
    setSelectedSlot('');
    setSlotData(null);
    setSubmitError(null);
  };

  const handleModeChange = (nextMode: BookingMode) => {
    setBookingMode(nextMode);
    setSubmitError(null);
    setFieldErrors({});
    if (nextMode === 'CLINIC_ASSIGN') {
      setDoctorId('');
      setSlotData(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setFieldErrors({});

    const nextErrors: Record<string, string> = {};
    if (!specialtyId) nextErrors.specialty_id = 'Vui lòng chọn chuyên khoa';
    if (bookingMode === 'SPECIFIC_DOCTOR' && !doctorId) {
      nextErrors.doctor_id = 'Vui lòng chọn bác sĩ hoặc chuyển sang chế độ để phòng khám sắp xếp';
    }
    if (!appointmentDate || appointmentDate < todayVn) {
      nextErrors.appointment_date = 'Vui lòng chọn ngày khám từ hôm nay trở đi';
    }
    if (!selectedSlot) {
      nextErrors.time_slot = 'Vui lòng chọn khung giờ khám';
    }
    if (symptoms.trim().length < 5) {
      nextErrors.symptoms = 'Vui lòng mô tả triệu chứng tối thiểu 5 ký tự';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const { appointment, message } = await createAppointmentApi({
        specialty_id: Number(specialtyId),
        doctor_id: bookingMode === 'SPECIFIC_DOCTOR' ? Number(doctorId) : null,
        appointment_date: appointmentDate,
        time_slot: selectedSlot as ClinicTimeSlot,
        symptoms: symptoms.trim(),
      });

      navigate('/patient/appointments', {
        replace: true,
        state: {
          bookingSuccess: message,
          highlightId: appointment.id,
        },
      });
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, 'Đặt lịch khám thất bại, vui lòng thử lại'));
      setFieldErrors(getApiFieldErrors(error));

      // Nếu bị 409 Conflict (vừa có người đặt trước) -> tải lại ngay khung giờ mới nhất
      if (
        axios.isAxiosError(error) &&
        error.response?.status === 409 &&
        bookingMode === 'SPECIFIC_DOCTOR' &&
        doctorId
      ) {
        void fetchAvailableSlots(Number(doctorId), appointmentDate);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const renderSlotButtons = (groupSlots: readonly ClinicTimeSlot[]) => {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {groupSlots.map((slot) => {
          let isAvailable = !isSlotPastInVietnam(appointmentDate, slot);
          let reasonLabel = isAvailable ? '' : 'Đã qua';

          if (bookingMode === 'SPECIFIC_DOCTOR') {
            if (!doctorId) {
              isAvailable = false;
              reasonLabel = 'Chọn BS';
            } else if (slotData) {
              const info = slotData.slots.find((s) => s.time_slot === slot);
              isAvailable = Boolean(info?.is_available);
              if (info?.reason === 'BOOKED') reasonLabel = 'Đã kín';
              else if (info?.reason === 'PAST') reasonLabel = 'Đã qua';
              else if (info?.reason === 'DOCTOR_UNAVAILABLE') reasonLabel = 'Tạm nghỉ';
            }
          }

          const isSelected = selectedSlot === slot && isAvailable;

          return (
            <button
              key={slot}
              type="button"
              disabled={!isAvailable || loadingSlots}
              onClick={() => setSelectedSlot(slot)}
              className={`h-11 px-3 rounded-lg border text-sm font-medium tabular-nums flex flex-col items-center justify-center transition-colors ${
                isSelected
                  ? 'bg-primary border-primary text-white'
                  : isAvailable
                    ? 'bg-surface border-border text-ink hover:border-primary hover:bg-primary-light/60'
                    : 'bg-page border-border text-ink-muted/70 cursor-not-allowed'
              }`}
            >
              <span>{slot}</span>
              {!isAvailable && reasonLabel && (
                <span className="text-[10px] font-normal leading-tight">{reasonLabel}</span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <AppLayout
      title="Đặt lịch khám ngoại trú"
      subtitle="Chọn chuyên khoa, bác sĩ hoặc để phòng khám sắp xếp — xếp lịch công bằng theo đúng khung giờ đặt"
      actions={
        <Link to="/patient/appointments" className="clinic-btn-secondary">
          Lịch hẹn của tôi
        </Link>
      }
    >
      <div className="space-y-6">
        {user?.needs_phone && (
          <div className="p-4 rounded-lg bg-status-pendingBg border border-amber-200 text-status-pendingText text-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Tài khoản của bạn chưa có số điện thoại liên hệ. Nên bổ sung để phòng khám tiện liên
                hệ khi cần điều phối lịch khám.
              </span>
            </div>
            <Link to="/profile" className="text-xs font-semibold underline whitespace-nowrap">
              Cập nhật hồ sơ
            </Link>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6" noValidate>
          {/* Cột trái: Form 4 bước rõ ràng */}
          <div className="lg:col-span-2 space-y-5">
            {/* Bước 1: Hình thức đặt lịch */}
            <section className="clinic-card p-5 space-y-3.5">
              <h2 className="text-sm font-semibold text-ink">1. Hình thức đặt lịch</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleModeChange('SPECIFIC_DOCTOR')}
                  className={`p-4 rounded-lg border text-left transition-colors space-y-1.5 ${
                    bookingMode === 'SPECIFIC_DOCTOR'
                      ? 'bg-primary-light border-primary text-ink'
                      : 'bg-surface border-border text-ink-secondary hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                      <UserCheck className="w-4 h-4 text-primary" />
                      Chọn bác sĩ cụ thể
                    </span>
                    <StatusBadge variant="confirmed" label="Xác nhận ngay" />
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    Xem trực tiếp khung giờ trống thật của bác sĩ và giữ chỗ ngay lập tức.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleModeChange('CLINIC_ASSIGN')}
                  className={`p-4 rounded-lg border text-left transition-colors space-y-1.5 ${
                    bookingMode === 'CLINIC_ASSIGN'
                      ? 'bg-primary-light border-primary text-ink'
                      : 'bg-surface border-border text-ink-secondary hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                      <Users className="w-4 h-4 text-primary" />
                      Để phòng khám sắp xếp
                    </span>
                    <StatusBadge variant="pending" label="Chờ điều phối" />
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    Chưa biết chọn bác sĩ nào? Quản trị phòng khám sẽ phân công bác sĩ đúng khoa phù
                    hợp.
                  </p>
                </button>
              </div>
            </section>

            {/* Bước 2: Chuyên khoa & Bác sĩ */}
            <section className="clinic-card p-5 space-y-4">
              <h2 className="text-sm font-semibold text-ink">2. Chọn chuyên khoa & bác sĩ</h2>

              <div className="flex flex-col gap-1">
                <label htmlFor="book-specialty" className="text-[13px] font-medium text-ink">
                  Chuyên khoa <span className="text-status-dangerText">*</span>
                </label>
                <select
                  id="book-specialty"
                  value={specialtyId}
                  onChange={(e) => handleSpecialtyChange(e.target.value)}
                  disabled={loadingSpecialties}
                  className={`clinic-input ${
                    fieldErrors.specialty_id ? 'border-status-dangerText' : ''
                  }`}
                >
                  <option value="">-- Chọn chuyên khoa --</option>
                  {specialties.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                {selectedSpecialty?.description && (
                  <p className="text-xs text-ink-muted mt-0.5">{selectedSpecialty.description}</p>
                )}
                {fieldErrors.specialty_id && (
                  <span className="text-xs text-status-dangerText">{fieldErrors.specialty_id}</span>
                )}
              </div>

              {bookingMode === 'SPECIFIC_DOCTOR' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[13px] font-medium text-ink">
                      Bác sĩ phụ trách <span className="text-status-dangerText">*</span>
                    </label>
                    {loadingDoctors && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                        Đang tải bác sĩ...
                      </span>
                    )}
                  </div>

                  {!specialtyId ? (
                    <div className="p-4 rounded-lg bg-page border border-border text-xs text-ink-muted">
                      Vui lòng chọn chuyên khoa trước để xem danh sách bác sĩ đang nhận lịch.
                    </div>
                  ) : doctors.length === 0 && !loadingDoctors ? (
                    <div className="p-4 rounded-lg bg-status-pendingBg border border-amber-200 text-xs text-status-pendingText space-y-2">
                      <p>
                        Hiện chưa có bác sĩ nào mở nhận lịch trực tiếp ở chuyên khoa này. Bạn có thể
                        chuyển sang chế độ <strong>Để phòng khám sắp xếp</strong>.
                      </p>
                      <button
                        type="button"
                        onClick={() => handleModeChange('CLINIC_ASSIGN')}
                        className="underline font-semibold"
                      >
                        Chuyển sang Để phòng khám sắp xếp
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {doctors.map((doc) => {
                        const active = String(doc.id) === doctorId;
                        return (
                          <button
                            key={doc.id}
                            type="button"
                            onClick={() => {
                              setDoctorId(String(doc.id));
                              setSubmitError(null);
                            }}
                            className={`p-3.5 rounded-lg border text-left transition-colors flex items-start gap-3 ${
                              active
                                ? 'bg-primary-light border-primary'
                                : 'bg-surface border-border hover:border-slate-300'
                            }`}
                          >
                            <div className="w-10 h-10 rounded-lg bg-surface border border-primary/20 text-primary text-xs font-semibold flex items-center justify-center shrink-0">
                              {getInitials(doc.full_name)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-ink truncate">
                                {doc.full_name}
                              </p>
                              <p className="text-xs text-ink-secondary tabular-nums">
                                {doc.experience_years} năm kinh nghiệm
                              </p>
                              {doc.bio && (
                                <p className="text-xs text-ink-muted line-clamp-2 mt-1">
                                  {doc.bio}
                                </p>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {fieldErrors.doctor_id && (
                    <span className="text-xs text-status-dangerText">{fieldErrors.doctor_id}</span>
                  )}
                </div>
              )}
            </section>

            {/* Bước 3: Chọn ngày & khung giờ */}
            <section className="clinic-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-ink">3. Chọn ngày & khung giờ khám</h2>
                {bookingMode === 'SPECIFIC_DOCTOR' && doctorId && (
                  <button
                    type="button"
                    onClick={() => void fetchAvailableSlots(Number(doctorId), appointmentDate)}
                    disabled={loadingSlots}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary-hover disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingSlots ? 'animate-spin' : ''}`} />
                    Làm mới slot trống
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div className="flex flex-col gap-1">
                  <label htmlFor="book-date" className="text-[13px] font-medium text-ink">
                    Ngày khám <span className="text-status-dangerText">*</span>
                  </label>
                  <input
                    id="book-date"
                    type="date"
                    min={todayVn}
                    value={appointmentDate}
                    onChange={(e) => {
                      setAppointmentDate(e.target.value);
                      setSubmitError(null);
                    }}
                    className={`clinic-input tabular-nums ${
                      fieldErrors.appointment_date ? 'border-status-dangerText' : ''
                    }`}
                  />
                  {fieldErrors.appointment_date && (
                    <span className="text-xs text-status-dangerText">
                      {fieldErrors.appointment_date}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-xs text-ink-muted pb-2">
                  <Clock className="w-4 h-4 text-primary shrink-0" />
                  <span>Giờ làm việc: Sáng 08:00–11:00 · Chiều 14:00–16:00</span>
                </div>
              </div>

              {slotError && (
                <div className="p-3 rounded-lg bg-status-dangerBg border border-red-200 text-xs text-status-dangerText">
                  {slotError}
                </div>
              )}

              {bookingMode === 'SPECIFIC_DOCTOR' && !doctorId ? (
                <div className="p-4 rounded-lg bg-page border border-border text-xs text-ink-muted">
                  Hãy chọn một bác sĩ ở bước 2 để kiểm tra các khung giờ còn trống.
                </div>
              ) : loadingSlots ? (
                <div className="p-6 rounded-lg bg-page border border-border flex items-center justify-center gap-2 text-xs text-ink-muted">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  Đang kiểm tra khung giờ trống từ hệ thống...
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-ink-secondary">Buổi sáng</p>
                    {renderSlotButtons(MORNING_SLOTS)}
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-ink-secondary">Buổi chiều</p>
                    {renderSlotButtons(AFTERNOON_SLOTS)}
                  </div>
                </div>
              )}

              {fieldErrors.time_slot && (
                <span className="text-xs text-status-dangerText">{fieldErrors.time_slot}</span>
              )}
            </section>

            {/* Bước 4: Triệu chứng / Lý do khám */}
            <section className="clinic-card p-5 space-y-3">
              <h2 className="text-sm font-semibold text-ink">4. Mô tả triệu chứng / Lý do khám</h2>
              <div className="flex flex-col gap-1">
                <label htmlFor="book-symptoms" className="text-[13px] font-medium text-ink">
                  Triệu chứng hiện tại <span className="text-status-dangerText">*</span>
                </label>
                <textarea
                  id="book-symptoms"
                  rows={4}
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  placeholder="Ví dụ: Đau âm ỉ vùng thượng vị, hay ợ chua sau ăn tối khoảng 3 ngày nay..."
                  className={`w-full px-3 py-2.5 rounded-lg bg-surface border text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 ${
                    fieldErrors.symptoms ? 'border-status-dangerText' : 'border-border'
                  }`}
                />
                <div className="flex items-center justify-between text-xs">
                  {fieldErrors.symptoms ? (
                    <span className="text-status-dangerText">{fieldErrors.symptoms}</span>
                  ) : (
                    <span className="text-ink-muted">
                      Mô tả rõ giúp bác sĩ chuẩn bị tốt hơn trước buổi khám.
                    </span>
                  )}
                  <span className="text-ink-muted tabular-nums">{symptoms.length}/1000</span>
                </div>
              </div>
            </section>
          </div>

          {/* Cột phải: Tóm tắt phiếu đặt lịch */}
          <aside className="space-y-4">
            <div className="clinic-card p-5 space-y-4 lg:sticky lg:top-24">
              <div className="pb-3 border-b border-border flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-ink">Tóm tắt lịch khám</h2>
                <StatusBadge
                  variant={bookingMode === 'SPECIFIC_DOCTOR' ? 'confirmed' : 'pending'}
                  label={bookingMode === 'SPECIFIC_DOCTOR' ? 'Xác nhận ngay' : 'Chờ điều phối'}
                />
              </div>

              <dl className="space-y-3 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-ink-muted inline-flex items-center gap-1.5">
                    <Stethoscope className="w-3.5 h-3.5" />
                    Chuyên khoa
                  </dt>
                  <dd className="font-medium text-ink text-right">
                    {selectedSpecialty?.name ?? 'Chưa chọn'}
                  </dd>
                </div>

                <div className="flex items-start justify-between gap-3">
                  <dt className="text-ink-muted inline-flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5" />
                    Bác sĩ
                  </dt>
                  <dd className="font-medium text-ink text-right">
                    {bookingMode === 'CLINIC_ASSIGN'
                      ? 'Phòng khám sắp xếp'
                      : selectedDoctor?.full_name ?? 'Chưa chọn'}
                  </dd>
                </div>

                <div className="flex items-start justify-between gap-3">
                  <dt className="text-ink-muted inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    Ngày khám
                  </dt>
                  <dd className="font-medium text-ink tabular-nums">
                    {appointmentDate ? formatDateVi(appointmentDate) : 'Chưa chọn'}
                  </dd>
                </div>

                <div className="flex items-start justify-between gap-3">
                  <dt className="text-ink-muted inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" />
                    Khung giờ
                  </dt>
                  <dd className="font-semibold text-primary tabular-nums">
                    {selectedSlot || 'Chưa chọn'}
                  </dd>
                </div>
              </dl>

              <div className="p-3 rounded-lg bg-primary-light border border-primary/20 text-xs text-primary flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <ul className="space-y-1">
                  <li>Phí khám được chốt sau khi bác sĩ hoàn tất thăm khám.</li>
                  <li>Có thể hủy lịch miễn phí trước giờ khám tối thiểu 2 tiếng.</li>
                </ul>
              </div>

              {submitError && (
                <div className="p-3 rounded-lg bg-status-dangerBg border border-red-200 text-xs text-status-dangerText flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="clinic-btn-primary w-full"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Đang xác nhận đặt lịch...
                  </>
                ) : (
                  <>
                    <CalendarPlus className="w-4 h-4" />
                    Xác nhận đặt lịch khám
                  </>
                )}
              </button>

              <p className="text-[11px] text-ink-muted text-center flex items-center justify-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-status-confirmedText" />
                Chống đặt trùng khung giờ tự động ở tầng CSDL
              </p>
            </div>
          </aside>
        </form>
      </div>
    </AppLayout>
  );
}
