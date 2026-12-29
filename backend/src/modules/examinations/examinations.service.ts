import { Gender, UserRole } from '../../types/auth';
import { AppError } from '../../utils/AppError';
import {
  AppointmentStatus,
  ClinicTimeSlot,
  getVietnamNowParts,
  isDateInPast,
} from '../appointments/appointments.constants';
import { MedicineUnit } from '../medicines/medicines.schema';
import * as examsRepo from './examinations.repository';
import {
  ExamineAppointmentInput,
  ListDoctorAppointmentsQuery,
} from './examinations.schema';

export interface DoctorDashboardStats {
  today: string;
  yesterday: string;
  waiting_today: number;
  completed_today: number;
  total_yesterday: number;
  total_confirmed_upcoming: number;
}

export interface PrescriptionItemDto {
  id: number;
  medicine_id: number;
  medicine_name: string;
  medicine_unit: MedicineUnit;
  quantity: number;
  dosage_instruction: string;
}

export interface MedicalRecordDto {
  id: number;
  appointment_id: number;
  appointment_date: string;
  time_slot: ClinicTimeSlot;
  symptoms: string;
  specialty_id: number;
  specialty_name: string;
  doctor_id: number | null;
  doctor_name: string | null;
  diagnosis: string;
  notes: string | null;
  follow_up_date: string | null;
  created_at: Date;
  prescriptions: PrescriptionItemDto[];
}

export interface DoctorAppointmentItem {
  id: number;
  patient_id: number;
  patient_name: string;
  patient_email: string;
  patient_phone: string | null;
  patient_gender: Gender | null;
  patient_date_of_birth: string | null;
  patient_address: string | null;
  specialty_id: number;
  specialty_name: string;
  doctor_id: number;
  doctor_name: string;
  appointment_date: string;
  time_slot: ClinicTimeSlot;
  symptoms: string;
  status: AppointmentStatus;
  cancel_reason: string | null;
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

export interface DoctorAppointmentDetail {
  appointment: DoctorAppointmentItem;
  current_record: MedicalRecordDto | null;
  patient_history: MedicalRecordDto[];
}

export interface AppointmentMedicalRecordResult {
  appointment: {
    id: number;
    appointment_date: string;
    time_slot: ClinicTimeSlot;
    symptoms: string;
    status: AppointmentStatus;
    specialty_id: number;
    specialty_name: string;
  };
  patient: {
    id: number;
    full_name: string;
    email: string;
    phone: string | null;
    gender: Gender | null;
    date_of_birth: string | null;
    address: string | null;
  };
  doctor: {
    id: number | null;
    full_name: string | null;
    specialty_name: string;
    experience_years: number | null;
  };
  record: {
    id: number;
    diagnosis: string;
    notes: string | null;
    follow_up_date: string | null;
    created_at: Date;
    prescriptions: PrescriptionItemDto[];
  };
  invoice: {
    id: number;
    invoice_code: string;
    amount: number;
    payment_status: 'UNPAID' | 'PAID';
    payment_method: 'CASH' | 'PAYOS' | null;
    paid_at: Date | null;
  } | null;
}

function getVietnamOffsetDateStr(offsetDays: number): string {
  const target = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
  return getVietnamNowParts(target).dateStr;
}

function mapPrescriptionItem(row: examsRepo.PrescriptionItemRow): PrescriptionItemDto {
  return {
    id: row.id,
    medicine_id: row.medicine_id,
    medicine_name: row.medicine_name,
    medicine_unit: row.medicine_unit,
    quantity: Number(row.quantity),
    dosage_instruction: row.dosage_instruction,
  };
}

function mapMedicalRecord(
  row: examsRepo.MedicalRecordRow,
  prescriptions: examsRepo.PrescriptionItemRow[],
): MedicalRecordDto {
  return {
    id: row.id,
    appointment_id: row.appointment_id,
    appointment_date: row.appointment_date,
    time_slot: row.time_slot,
    symptoms: row.symptoms,
    specialty_id: row.specialty_id,
    specialty_name: row.specialty_name,
    doctor_id: row.doctor_id,
    doctor_name: row.doctor_name,
    diagnosis: row.diagnosis,
    notes: row.notes,
    follow_up_date: row.follow_up_date,
    created_at: row.created_at,
    prescriptions: prescriptions.map(mapPrescriptionItem),
  };
}

function mapDoctorAppointmentRow(row: examsRepo.DoctorQueueAppointmentRow): DoctorAppointmentItem {
  return {
    id: row.id,
    patient_id: row.patient_id,
    patient_name: row.patient_name,
    patient_email: row.patient_email,
    patient_phone: row.patient_phone,
    patient_gender: row.patient_gender,
    patient_date_of_birth: row.patient_date_of_birth,
    patient_address: row.patient_address,
    specialty_id: row.specialty_id,
    specialty_name: row.specialty_name,
    doctor_id: row.doctor_id,
    doctor_name: row.doctor_name,
    appointment_date: row.appointment_date,
    time_slot: row.time_slot,
    symptoms: row.symptoms,
    status: row.status,
    cancel_reason: row.cancel_reason,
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

export async function getDoctorDashboard(doctorId: number): Promise<DoctorDashboardStats> {
  const today = getVietnamOffsetDateStr(0);
  const yesterday = getVietnamOffsetDateStr(-1);

  const row = await examsRepo.getDoctorDashboardStats(doctorId, today, yesterday);
  return {
    today,
    yesterday,
    waiting_today: Number(row.waiting_today ?? 0),
    completed_today: Number(row.completed_today ?? 0),
    total_yesterday: Number(row.total_yesterday ?? 0),
    total_confirmed_upcoming: Number(row.total_confirmed_upcoming ?? 0),
  };
}

export async function listDoctorAppointments(
  doctorId: number,
  query: ListDoctorAppointmentsQuery,
): Promise<{
  items: DoctorAppointmentItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}> {
  const { rows, total } = await examsRepo.findDoctorAppointments({
    doctorId,
    date: query.date,
    status: query.status,
    search: query.search,
    page: query.page,
    limit: query.limit,
  });

  return {
    items: rows.map(mapDoctorAppointmentRow),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getDoctorAppointmentDetail(
  doctorId: number,
  appointmentId: number,
): Promise<DoctorAppointmentDetail> {
  const row = await examsRepo.findDoctorAppointmentById(appointmentId);
  if (!row) {
    throw new AppError(404, 'Không tìm thấy lịch hẹn');
  }

  if (row.doctor_id !== doctorId) {
    throw new AppError(403, 'Bạn không có quyền truy cập ca khám của bác sĩ khác');
  }

  const [currentRecordData, historyData] = await Promise.all([
    examsRepo.findMedicalRecordByAppointmentId(appointmentId),
    examsRepo.findPatientMedicalHistory(row.patient_id, appointmentId, 10),
  ]);

  const currentRecord = currentRecordData
    ? mapMedicalRecord(currentRecordData.record, currentRecordData.prescriptions)
    : null;

  const patientHistory = historyData.records.map((rec) =>
    mapMedicalRecord(rec, historyData.prescriptionsByRecordId.get(rec.id) ?? []),
  );

  return {
    appointment: mapDoctorAppointmentRow(row),
    current_record: currentRecord,
    patient_history: patientHistory,
  };
}

export async function examineAppointment(
  doctorId: number,
  appointmentId: number,
  input: ExamineAppointmentInput,
): Promise<DoctorAppointmentDetail> {
  if (input.follow_up_date && isDateInPast(input.follow_up_date)) {
    throw new AppError(400, 'Ngày hẹn tái khám không thể nằm trong quá khứ');
  }

  // Kiểm tra không trùng medicine_id trong cùng 1 đơn thuốc
  const seenMedicineIds = new Set<number>();
  for (const item of input.prescriptions) {
    if (seenMedicineIds.has(item.medicine_id)) {
      throw new AppError(400, 'Không được kê trùng cùng một loại thuốc trong một đơn thuốc');
    }
    seenMedicineIds.add(item.medicine_id);
  }

  const todayCompact = getVietnamOffsetDateStr(0).replace(/-/g, '');
  const invoiceCode = `INV-${todayCompact}-${String(appointmentId).padStart(4, '0')}`;

  await examsRepo.withTransaction(async (connection) => {
    const locked = await examsRepo.lockAppointmentForExamination(connection, appointmentId);
    if (!locked) {
      throw new AppError(404, 'Không tìm thấy lịch hẹn');
    }

    if (locked.doctor_id !== doctorId) {
      throw new AppError(403, 'Bạn chỉ được thực hiện khám cho lịch hẹn được phân công cho mình');
    }

    if (locked.status !== 'CONFIRMED') {
      throw new AppError(
        409,
        locked.status === 'COMPLETED'
          ? 'Ca khám này đã được hoàn tất trước đó'
          : 'Chỉ có thể khám cho lịch hẹn đang ở trạng thái Đã xác nhận (CONFIRMED)',
      );
    }

    const medicineIds = Array.from(seenMedicineIds);
    if (medicineIds.length > 0) {
      const activeIds = await examsRepo.findExistingActiveMedicineIdsInTx(connection, medicineIds);
      const invalidIds = medicineIds.filter((id) => !activeIds.has(id));
      if (invalidIds.length > 0) {
        throw new AppError(
          400,
          'Một hoặc nhiều loại thuốc được kê không tồn tại hoặc đã ngừng sử dụng trong danh mục',
        );
      }
    }

    const medicalRecordId = await examsRepo.insertMedicalRecordInTx(connection, {
      appointmentId,
      diagnosis: input.diagnosis,
      notes: input.notes ?? null,
      followUpDate: input.follow_up_date ?? null,
    });

    await examsRepo.insertPrescriptionItemsInTx(connection, medicalRecordId, input.prescriptions);

    await examsRepo.insertUnpaidInvoiceInTx(connection, {
      invoiceCode,
      appointmentId,
      patientId: locked.patient_id,
      amount: input.examination_fee,
    });

    await examsRepo.markAppointmentCompletedInTx(connection, appointmentId);
  });

  return getDoctorAppointmentDetail(doctorId, appointmentId);
}

export async function getAppointmentMedicalRecord(
  appointmentId: number,
  actor: { userId: number; role: UserRole; doctorId: number | null },
): Promise<AppointmentMedicalRecordResult> {
  const header = await examsRepo.findAppointmentRecordHeaderById(appointmentId);
  if (!header) {
    throw new AppError(404, 'Không tìm thấy lịch hẹn');
  }

  // Chống IDOR tuyệt đối theo 3 vai trò (SRS FR-08)
  if (actor.role === 'PATIENT' && header.patient_id !== actor.userId) {
    throw new AppError(403, 'Bạn không có quyền xem bệnh án và đơn thuốc của bệnh nhân khác');
  }

  if (actor.role === 'DOCTOR' && (actor.doctorId === null || header.doctor_id !== actor.doctorId)) {
    throw new AppError(403, 'Bạn chỉ có quyền xem đơn thuốc của các ca khám do mình phụ trách');
  }

  const recordData = await examsRepo.findMedicalRecordByAppointmentId(appointmentId);
  if (!recordData) {
    throw new AppError(404, 'Lịch hẹn này chưa có bệnh án và đơn thuốc điện tử');
  }

  return {
    appointment: {
      id: header.id,
      appointment_date: header.appointment_date,
      time_slot: header.time_slot,
      symptoms: header.symptoms,
      status: header.status,
      specialty_id: header.specialty_id,
      specialty_name: header.specialty_name,
    },
    patient: {
      id: header.patient_id,
      full_name: header.patient_name,
      email: header.patient_email,
      phone: header.patient_phone,
      gender: header.patient_gender,
      date_of_birth: header.patient_date_of_birth,
      address: header.patient_address,
    },
    doctor: {
      id: header.doctor_id,
      full_name: header.doctor_name,
      specialty_name: header.specialty_name,
      experience_years:
        header.doctor_experience_years !== null ? Number(header.doctor_experience_years) : null,
    },
    record: {
      id: recordData.record.id,
      diagnosis: recordData.record.diagnosis,
      notes: recordData.record.notes,
      follow_up_date: recordData.record.follow_up_date,
      created_at: recordData.record.created_at,
      prescriptions: recordData.prescriptions.map(mapPrescriptionItem),
    },
    invoice:
      header.invoice_id !== null &&
      header.invoice_code !== null &&
      header.invoice_amount !== null &&
      header.invoice_payment_status !== null
        ? {
            id: header.invoice_id,
            invoice_code: header.invoice_code,
            amount: Number(header.invoice_amount),
            payment_status: header.invoice_payment_status,
            payment_method: header.invoice_payment_method,
            paid_at: header.invoice_paid_at,
          }
        : null,
  };
}
