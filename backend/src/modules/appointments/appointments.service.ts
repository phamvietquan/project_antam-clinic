import { UserRole } from '../../types/auth';
import { AppError } from '../../utils/AppError';
import * as doctorsRepo from '../doctors/doctors.repository';
import * as specialtiesRepo from '../specialties/specialties.repository';
import {
  AppointmentStatus,
  CANCELLABLE_STATUSES,
  CLINIC_TIME_SLOTS,
  ClinicTimeSlot,
  hasMinimumCancelNotice,
  isDateInPast,
  isSlotInPast,
  MIN_CANCEL_NOTICE_HOURS,
} from './appointments.constants';
import * as appointmentsRepo from './appointments.repository';
import {
  AssignDoctorInput,
  CancelAppointmentInput,
  CreateAppointmentInput,
  ListAdminAppointmentsQuery,
  ListMyAppointmentsQuery,
} from './appointments.schema';

export type SlotUnavailableReason = 'BOOKED' | 'PAST' | 'DOCTOR_UNAVAILABLE' | null;

export interface SlotStatusItem {
  time_slot: ClinicTimeSlot;
  is_available: boolean;
  reason: SlotUnavailableReason;
}

export interface DoctorAvailableSlotsResult {
  doctor_id: number;
  doctor_name: string;
  specialty_id: number;
  specialty_name: string;
  date: string;
  is_doctor_available: boolean;
  is_past_date: boolean;
  available_slots: ClinicTimeSlot[];
  slots: SlotStatusItem[];
}

export interface AppointmentItem {
  id: number;
  patient_id: number;
  patient_name: string;
  patient_email: string;
  patient_phone: string | null;
  specialty_id: number;
  specialty_name: string;
  doctor_id: number | null;
  doctor_name: string | null;
  doctor_experience_years: number | null;
  appointment_date: string;
  time_slot: ClinicTimeSlot;
  symptoms: string;
  status: AppointmentStatus;
  cancel_reason: string | null;
  can_cancel: boolean;
  has_medical_record: boolean;
  invoice: {
    id: number;
    invoice_code: string;
    amount: number;
    payment_status: 'UNPAID' | 'PAID';
  } | null;
  created_at: Date;
  updated_at: Date;
}

export interface AvailableDoctorOption {
  id: number;
  full_name: string;
  specialty_id: number;
  specialty_name: string;
  experience_years: number;
  bio: string | null;
}

function isMysqlDuplicateError(error: unknown): boolean {
  return (
    error !== null &&
    typeof error === 'object' &&
    'code' in error &&
    (error as { code?: string }).code === 'ER_DUP_ENTRY'
  );
}

function mapAppointmentRow(row: appointmentsRepo.AppointmentDetailRow): AppointmentItem {
  const canCancel =
    CANCELLABLE_STATUSES.includes(row.status) &&
    hasMinimumCancelNotice(row.appointment_date, row.time_slot);

  return {
    id: row.id,
    patient_id: row.patient_id,
    patient_name: row.patient_name,
    patient_email: row.patient_email,
    patient_phone: row.patient_phone,
    specialty_id: row.specialty_id,
    specialty_name: row.specialty_name,
    doctor_id: row.doctor_id,
    doctor_name: row.doctor_name,
    doctor_experience_years:
      row.doctor_experience_years !== null ? Number(row.doctor_experience_years) : null,
    appointment_date: row.appointment_date,
    time_slot: row.time_slot,
    symptoms: row.symptoms,
    status: row.status,
    cancel_reason: row.cancel_reason,
    can_cancel: canCancel,
    has_medical_record: Boolean(row.has_medical_record),
    invoice:
      row.invoice_id !== null &&
      row.invoice_code !== null &&
      row.invoice_amount !== null &&
      row.invoice_payment_status !== null
        ? {
            id: row.invoice_id,
            invoice_code: row.invoice_code,
            amount: Number(row.invoice_amount),
            payment_status: row.invoice_payment_status,
          }
        : null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function getDoctorAvailableSlots(
  doctorId: number,
  date: string,
): Promise<DoctorAvailableSlotsResult> {
  const doctor = await doctorsRepo.findDoctorById(doctorId);
  if (!doctor || !doctor.is_active) {
    throw new AppError(404, 'Không tìm thấy bác sĩ');
  }

  const specialty = await specialtiesRepo.findSpecialtyById(doctor.specialty_id);
  const isDoctorAvailable = Boolean(doctor.is_available) && Boolean(specialty?.is_active ?? false);
  const pastDate = isDateInPast(date);

  if (!isDoctorAvailable) {
    const slots: SlotStatusItem[] = CLINIC_TIME_SLOTS.map((slot) => ({
      time_slot: slot,
      is_available: false,
      reason: 'DOCTOR_UNAVAILABLE',
    }));
    return {
      doctor_id: doctor.id,
      doctor_name: doctor.full_name,
      specialty_id: doctor.specialty_id,
      specialty_name: doctor.specialty_name,
      date,
      is_doctor_available: false,
      is_past_date: pastDate,
      available_slots: [],
      slots,
    };
  }

  if (pastDate) {
    const slots: SlotStatusItem[] = CLINIC_TIME_SLOTS.map((slot) => ({
      time_slot: slot,
      is_available: false,
      reason: 'PAST',
    }));
    return {
      doctor_id: doctor.id,
      doctor_name: doctor.full_name,
      specialty_id: doctor.specialty_id,
      specialty_name: doctor.specialty_name,
      date,
      is_doctor_available: true,
      is_past_date: true,
      available_slots: [],
      slots,
    };
  }

  const bookedList = await appointmentsRepo.findBookedSlotsByDoctorAndDate(doctorId, date);
  const bookedSet = new Set(bookedList);

  const slots: SlotStatusItem[] = CLINIC_TIME_SLOTS.map((slot) => {
    if (bookedSet.has(slot)) {
      return { time_slot: slot, is_available: false, reason: 'BOOKED' };
    }
    if (isSlotInPast(date, slot)) {
      return { time_slot: slot, is_available: false, reason: 'PAST' };
    }
    return { time_slot: slot, is_available: true, reason: null };
  });

  return {
    doctor_id: doctor.id,
    doctor_name: doctor.full_name,
    specialty_id: doctor.specialty_id,
    specialty_name: doctor.specialty_name,
    date,
    is_doctor_available: true,
    is_past_date: false,
    available_slots: slots.filter((s) => s.is_available).map((s) => s.time_slot),
    slots,
  };
}

export async function createPatientAppointment(
  patientId: number,
  input: CreateAppointmentInput,
): Promise<AppointmentItem> {
  if (isDateInPast(input.appointment_date)) {
    throw new AppError(400, 'Không thể đặt lịch khám cho ngày trong quá khứ');
  }

  if (isSlotInPast(input.appointment_date, input.time_slot)) {
    throw new AppError(400, 'Khung giờ khám đã qua, vui lòng chọn khung giờ khác');
  }

  const specialty = await specialtiesRepo.findSpecialtyById(input.specialty_id);
  if (!specialty || !specialty.is_active) {
    throw new AppError(400, 'Chuyên khoa không tồn tại hoặc đang ngừng hoạt động');
  }

  const hasPatientConflict = await appointmentsRepo.hasPatientActiveAppointmentAtSlot(
    patientId,
    input.appointment_date,
    input.time_slot,
  );
  if (hasPatientConflict) {
    throw new AppError(
      409,
      'Bạn đã có một lịch khám khác vào khung giờ này. Vui lòng chọn khung giờ khác.',
    );
  }

  const doctorId = input.doctor_id ?? null;
  let status: 'PENDING' | 'CONFIRMED' = 'PENDING';

  if (doctorId !== null) {
    const doctor = await doctorsRepo.findDoctorById(doctorId);
    if (!doctor || !doctor.is_active) {
      throw new AppError(404, 'Không tìm thấy bác sĩ được chọn');
    }

    if (!doctor.is_available) {
      throw new AppError(400, 'Bác sĩ này hiện đang tạm ngưng nhận lịch khám');
    }

    if (doctor.specialty_id !== input.specialty_id) {
      throw new AppError(400, 'Bác sĩ được chọn không thuộc chuyên khoa bạn đã chọn');
    }

    status = 'CONFIRMED';
  }

  let newId: number;
  try {
    newId = await appointmentsRepo.createAppointment({
      patientId,
      specialtyId: input.specialty_id,
      doctorId,
      appointmentDate: input.appointment_date,
      timeSlot: input.time_slot,
      symptoms: input.symptoms,
      status,
    });
  } catch (error) {
    if (isMysqlDuplicateError(error)) {
      throw new AppError(
        409,
        'Khung giờ này vừa có người đặt, vui lòng chọn khung giờ hoặc bác sĩ khác',
      );
    }
    throw error;
  }

  const created = await appointmentsRepo.findAppointmentById(newId);
  if (!created) {
    throw new AppError(500, 'Không thể tải thông tin lịch hẹn vừa tạo');
  }

  return mapAppointmentRow(created);
}

export async function listMyAppointments(
  patientId: number,
  query: ListMyAppointmentsQuery,
): Promise<{
  items: AppointmentItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}> {
  const { rows, total } = await appointmentsRepo.findAppointmentsByPatient({
    patientId,
    status: query.status,
    page: query.page,
    limit: query.limit,
  });

  return {
    items: rows.map(mapAppointmentRow),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function cancelAppointment(
  appointmentId: number,
  actor: { userId: number; role: UserRole },
  input: CancelAppointmentInput,
): Promise<AppointmentItem> {
  await appointmentsRepo.withTransaction(async (connection) => {
    const locked = await appointmentsRepo.lockAppointmentForUpdate(connection, appointmentId);
    if (!locked) {
      throw new AppError(404, 'Không tìm thấy lịch hẹn');
    }

    if (actor.role === 'PATIENT' && locked.patient_id !== actor.userId) {
      throw new AppError(403, 'Bạn không có quyền hủy lịch hẹn của bệnh nhân khác');
    }

    if (!CANCELLABLE_STATUSES.includes(locked.status)) {
      throw new AppError(
        409,
        'Chỉ có thể hủy lịch hẹn đang ở trạng thái chờ điều phối hoặc đã xác nhận',
      );
    }

    if (actor.role === 'PATIENT' && !hasMinimumCancelNotice(locked.appointment_date, locked.time_slot)) {
      throw new AppError(
        400,
        `Chỉ được hủy lịch trước giờ khám ít nhất ${MIN_CANCEL_NOTICE_HOURS} tiếng`,
      );
    }

    const reason =
      input.cancel_reason ??
      (actor.role === 'ADMIN' ? 'Quản trị viên phòng khám hủy lịch' : null);

    await appointmentsRepo.updateAppointmentCancelInTx(connection, appointmentId, reason);
  });

  const updated = await appointmentsRepo.findAppointmentById(appointmentId);
  if (!updated) {
    throw new AppError(404, 'Không tìm thấy lịch hẹn sau khi hủy');
  }

  return mapAppointmentRow(updated);
}

export async function listAdminAppointments(query: ListAdminAppointmentsQuery): Promise<{
  items: AppointmentItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}> {
  const { rows, total } = await appointmentsRepo.findAdminAppointments({
    status: query.status,
    date: query.date,
    specialtyId: query.specialtyId,
    doctorId: query.doctorId,
    search: query.search,
    page: query.page,
    limit: query.limit,
  });

  return {
    items: rows.map(mapAppointmentRow),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getAvailableDoctorsForAppointment(appointmentId: number): Promise<{
  appointment_id: number;
  specialty_id: number;
  specialty_name: string;
  appointment_date: string;
  time_slot: ClinicTimeSlot;
  doctors: AvailableDoctorOption[];
}> {
  const appointment = await appointmentsRepo.findAppointmentById(appointmentId);
  if (!appointment) {
    throw new AppError(404, 'Không tìm thấy lịch hẹn');
  }

  const rows = await appointmentsRepo.findAvailableDoctorsForSlot(
    appointment.specialty_id,
    appointment.appointment_date,
    appointment.time_slot,
  );

  return {
    appointment_id: appointment.id,
    specialty_id: appointment.specialty_id,
    specialty_name: appointment.specialty_name,
    appointment_date: appointment.appointment_date,
    time_slot: appointment.time_slot,
    doctors: rows.map((row) => ({
      id: row.id,
      full_name: row.full_name,
      specialty_id: row.specialty_id,
      specialty_name: row.specialty_name,
      experience_years: Number(row.experience_years ?? 0),
      bio: row.bio,
    })),
  };
}

export async function assignDoctorToAppointment(
  appointmentId: number,
  input: AssignDoctorInput,
): Promise<AppointmentItem> {
  await appointmentsRepo.withTransaction(async (connection) => {
    const locked = await appointmentsRepo.lockAppointmentForUpdate(connection, appointmentId);
    if (!locked) {
      throw new AppError(404, 'Không tìm thấy lịch hẹn');
    }

    if (locked.status !== 'PENDING') {
      throw new AppError(409, 'Chỉ có thể gán bác sĩ cho lịch hẹn đang ở trạng thái chờ điều phối (PENDING)');
    }

    const doctor = await appointmentsRepo.findDoctorCheckInTx(connection, input.doctor_id);
    if (!doctor || !doctor.is_active) {
      throw new AppError(404, 'Không tìm thấy bác sĩ hoặc tài khoản bác sĩ đã bị khóa');
    }

    if (!doctor.is_available || !doctor.specialty_is_active) {
      throw new AppError(400, 'Bác sĩ này hiện đang tạm ngưng nhận lịch khám');
    }

    if (doctor.specialty_id !== locked.specialty_id) {
      throw new AppError(400, 'Bác sĩ được chọn không thuộc chuyên khoa của lịch hẹn này');
    }

    try {
      await appointmentsRepo.updateAppointmentAssignDoctorInTx(
        connection,
        appointmentId,
        input.doctor_id,
      );
    } catch (error) {
      if (isMysqlDuplicateError(error)) {
        throw new AppError(
          409,
          'Bác sĩ này đã có lịch khám ở khung giờ đó, vui lòng chọn bác sĩ khác',
        );
      }
      throw error;
    }
  });

  const updated = await appointmentsRepo.findAppointmentById(appointmentId);
  if (!updated) {
    throw new AppError(404, 'Không tìm thấy lịch hẹn sau khi điều phối');
  }

  return mapAppointmentRow(updated);
}
