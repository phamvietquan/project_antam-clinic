import { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { dbPool, SqlParam, withTransaction } from '../../config/db';
import { Gender } from '../../types/auth';
import { AppointmentStatus, ClinicTimeSlot } from '../appointments/appointments.constants';
import { MedicineUnit } from '../medicines/medicines.schema';

export interface DoctorDashboardStatsRow extends RowDataPacket {
  waiting_today: number;
  completed_today: number;
  total_yesterday: number;
  total_confirmed_upcoming: number;
}

export interface DoctorQueueAppointmentRow extends RowDataPacket {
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
  has_medical_record: number | boolean;
  invoice_id: number | null;
  invoice_code: string | null;
  invoice_amount: string | number | null;
  invoice_payment_status: 'UNPAID' | 'PAID' | null;
  created_at: Date;
  updated_at: Date;
}

export interface AppointmentRecordHeaderRow extends RowDataPacket {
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
  doctor_id: number | null;
  doctor_name: string | null;
  doctor_experience_years: number | null;
  appointment_date: string;
  time_slot: ClinicTimeSlot;
  symptoms: string;
  status: AppointmentStatus;
  invoice_id: number | null;
  invoice_code: string | null;
  invoice_amount: string | number | null;
  invoice_payment_status: 'UNPAID' | 'PAID' | null;
  invoice_payment_method: 'CASH' | 'PAYOS' | null;
  invoice_paid_at: Date | null;
}

export interface MedicalRecordRow extends RowDataPacket {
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
}

export interface PrescriptionItemRow extends RowDataPacket {
  id: number;
  medical_record_id: number;
  medicine_id: number;
  medicine_name: string;
  medicine_unit: MedicineUnit;
  quantity: number;
  dosage_instruction: string;
}

export interface LockedExaminationAppointmentRow extends RowDataPacket {
  id: number;
  patient_id: number;
  doctor_id: number | null;
  specialty_id: number;
  appointment_date: string;
  time_slot: ClinicTimeSlot;
  status: AppointmentStatus;
}

interface CountRow extends RowDataPacket {
  total: number;
}

interface ActiveMedicineIdRow extends RowDataPacket {
  id: number;
}

const DOCTOR_APPOINTMENT_SELECT = `
  SELECT
    a.id,
    a.patient_id,
    p.full_name AS patient_name,
    p.email AS patient_email,
    p.phone AS patient_phone,
    p.gender AS patient_gender,
    p.date_of_birth AS patient_date_of_birth,
    p.address AS patient_address,
    a.specialty_id,
    s.name AS specialty_name,
    a.doctor_id,
    du.full_name AS doctor_name,
    a.appointment_date,
    a.time_slot,
    a.symptoms,
    a.status,
    a.cancel_reason,
    IF(mr.id IS NOT NULL, 1, 0) AS has_medical_record,
    inv.id AS invoice_id,
    inv.invoice_code,
    inv.amount AS invoice_amount,
    inv.payment_status AS invoice_payment_status,
    a.created_at,
    a.updated_at
  FROM appointments a
  INNER JOIN users p ON p.id = a.patient_id
  INNER JOIN specialties s ON s.id = a.specialty_id
  INNER JOIN doctors d ON d.id = a.doctor_id
  INNER JOIN users du ON du.id = d.user_id
  LEFT JOIN medical_records mr ON mr.appointment_id = a.id
  LEFT JOIN invoices inv ON inv.appointment_id = a.id
`;

export async function getDoctorDashboardStats(
  doctorId: number,
  todayStr: string,
  yesterdayStr: string,
): Promise<DoctorDashboardStatsRow> {
  const [rows] = await dbPool.execute<DoctorDashboardStatsRow[]>(
    `SELECT
       COALESCE(SUM(CASE WHEN appointment_date = ? AND status = 'CONFIRMED' THEN 1 ELSE 0 END), 0) AS waiting_today,
       COALESCE(SUM(CASE WHEN appointment_date = ? AND status = 'COMPLETED' THEN 1 ELSE 0 END), 0) AS completed_today,
       COALESCE(SUM(CASE WHEN appointment_date = ? AND status = 'COMPLETED' THEN 1 ELSE 0 END), 0) AS total_yesterday,
       COALESCE(SUM(CASE WHEN appointment_date >= ? AND status = 'CONFIRMED' THEN 1 ELSE 0 END), 0) AS total_confirmed_upcoming
     FROM appointments
     WHERE doctor_id = ?`,
    [todayStr, todayStr, yesterdayStr, todayStr, doctorId],
  );
  return (
    rows[0] ?? ({
      waiting_today: 0,
      completed_today: 0,
      total_yesterday: 0,
      total_confirmed_upcoming: 0,
    } as DoctorDashboardStatsRow)
  );
}

export async function findDoctorAppointments(params: {
  doctorId: number;
  date?: string;
  status?: AppointmentStatus;
  search?: string;
  page: number;
  limit: number;
}): Promise<{ rows: DoctorQueueAppointmentRow[]; total: number }> {
  const conditions: string[] = ['a.doctor_id = ?'];
  const values: SqlParam[] = [params.doctorId];

  if (params.date) {
    conditions.push('a.appointment_date = ?');
    values.push(params.date);
  }

  if (params.status) {
    conditions.push('a.status = ?');
    values.push(params.status);
  }

  if (params.search) {
    conditions.push('(p.full_name LIKE ? OR p.phone LIKE ? OR a.symptoms LIKE ?)');
    const like = `%${params.search}%`;
    values.push(like, like, like);
  }

  const whereClause = conditions.join(' AND ');

  const [countRows] = await dbPool.execute<CountRow[]>(
    `SELECT COUNT(*) AS total
     FROM appointments a
     INNER JOIN users p ON p.id = a.patient_id
     WHERE ${whereClause}`,
    values,
  );
  const total = Number(countRows[0]?.total ?? 0);

  const offset = (params.page - 1) * params.limit;
  // Hàng đợi công bằng tuyệt đối theo ngày, khung giờ và thời điểm đặt (không VIP)
  const orderBy =
    params.status === 'COMPLETED'
      ? 'a.appointment_date DESC, a.time_slot DESC, a.id DESC'
      : 'a.appointment_date ASC, a.time_slot ASC, a.created_at ASC';

  const [rows] = await dbPool.execute<DoctorQueueAppointmentRow[]>(
    `${DOCTOR_APPOINTMENT_SELECT}
     WHERE ${whereClause}
     ORDER BY ${orderBy}
     LIMIT ${params.limit} OFFSET ${offset}`,
    values,
  );

  return { rows, total };
}

export async function findDoctorAppointmentById(
  appointmentId: number,
): Promise<DoctorQueueAppointmentRow | null> {
  const [rows] = await dbPool.execute<DoctorQueueAppointmentRow[]>(
    `${DOCTOR_APPOINTMENT_SELECT} WHERE a.id = ? LIMIT 1`,
    [appointmentId],
  );
  return rows[0] ?? null;
}

export async function findAppointmentRecordHeaderById(
  appointmentId: number,
): Promise<AppointmentRecordHeaderRow | null> {
  const [rows] = await dbPool.execute<AppointmentRecordHeaderRow[]>(
    `SELECT
       a.id,
       a.patient_id,
       p.full_name AS patient_name,
       p.email AS patient_email,
       p.phone AS patient_phone,
       p.gender AS patient_gender,
       p.date_of_birth AS patient_date_of_birth,
       p.address AS patient_address,
       a.specialty_id,
       s.name AS specialty_name,
       a.doctor_id,
       du.full_name AS doctor_name,
       d.experience_years AS doctor_experience_years,
       a.appointment_date,
       a.time_slot,
       a.symptoms,
       a.status,
       inv.id AS invoice_id,
       inv.invoice_code,
       inv.amount AS invoice_amount,
       inv.payment_status AS invoice_payment_status,
       inv.payment_method AS invoice_payment_method,
       inv.paid_at AS invoice_paid_at
     FROM appointments a
     INNER JOIN users p ON p.id = a.patient_id
     INNER JOIN specialties s ON s.id = a.specialty_id
     LEFT JOIN doctors d ON d.id = a.doctor_id
     LEFT JOIN users du ON du.id = d.user_id
     LEFT JOIN invoices inv ON inv.appointment_id = a.id
     WHERE a.id = ?
     LIMIT 1`,
    [appointmentId],
  );
  return rows[0] ?? null;
}

export async function findPatientMedicalHistory(
  patientId: number,
  excludeAppointmentId?: number,
  limit = 10,
): Promise<{ records: MedicalRecordRow[]; prescriptionsByRecordId: Map<number, PrescriptionItemRow[]> }> {
  const conditions: string[] = ['a.patient_id = ?'];
  const values: SqlParam[] = [patientId];

  if (excludeAppointmentId !== undefined) {
    conditions.push('mr.appointment_id <> ?');
    values.push(excludeAppointmentId);
  }

  const [records] = await dbPool.execute<MedicalRecordRow[]>(
    `SELECT
       mr.id,
       mr.appointment_id,
       a.appointment_date,
       a.time_slot,
       a.symptoms,
       a.specialty_id,
       s.name AS specialty_name,
       a.doctor_id,
       du.full_name AS doctor_name,
       mr.diagnosis,
       mr.notes,
       mr.follow_up_date,
       mr.created_at
     FROM medical_records mr
     INNER JOIN appointments a ON a.id = mr.appointment_id
     INNER JOIN specialties s ON s.id = a.specialty_id
     LEFT JOIN doctors d ON d.id = a.doctor_id
     LEFT JOIN users du ON du.id = d.user_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY mr.id DESC
     LIMIT ${limit}`,
    values,
  );

  const prescriptionsByRecordId = new Map<number, PrescriptionItemRow[]>();
  if (records.length === 0) {
    return { records, prescriptionsByRecordId };
  }

  const recordIds = records.map((r) => r.id);
  const placeholders = recordIds.map(() => '?').join(', ');
  const [items] = await dbPool.execute<PrescriptionItemRow[]>(
    `SELECT
       pi.id,
       pi.medical_record_id,
       pi.medicine_id,
       m.name AS medicine_name,
       m.unit AS medicine_unit,
       pi.quantity,
       pi.dosage_instruction
     FROM prescription_items pi
     INNER JOIN medicines m ON m.id = pi.medicine_id
     WHERE pi.medical_record_id IN (${placeholders})
     ORDER BY pi.id ASC`,
    recordIds,
  );

  for (const item of items) {
    const list = prescriptionsByRecordId.get(item.medical_record_id) ?? [];
    list.push(item);
    prescriptionsByRecordId.set(item.medical_record_id, list);
  }

  return { records, prescriptionsByRecordId };
}

export async function findMedicalRecordByAppointmentId(appointmentId: number): Promise<{
  record: MedicalRecordRow;
  prescriptions: PrescriptionItemRow[];
} | null> {
  const [records] = await dbPool.execute<MedicalRecordRow[]>(
    `SELECT
       mr.id,
       mr.appointment_id,
       a.appointment_date,
       a.time_slot,
       a.symptoms,
       a.specialty_id,
       s.name AS specialty_name,
       a.doctor_id,
       du.full_name AS doctor_name,
       mr.diagnosis,
       mr.notes,
       mr.follow_up_date,
       mr.created_at
     FROM medical_records mr
     INNER JOIN appointments a ON a.id = mr.appointment_id
     INNER JOIN specialties s ON s.id = a.specialty_id
     LEFT JOIN doctors d ON d.id = a.doctor_id
     LEFT JOIN users du ON du.id = d.user_id
     WHERE mr.appointment_id = ?
     LIMIT 1`,
    [appointmentId],
  );

  const record = records[0];
  if (!record) return null;

  const [prescriptions] = await dbPool.execute<PrescriptionItemRow[]>(
    `SELECT
       pi.id,
       pi.medical_record_id,
       pi.medicine_id,
       m.name AS medicine_name,
       m.unit AS medicine_unit,
       pi.quantity,
       pi.dosage_instruction
     FROM prescription_items pi
     INNER JOIN medicines m ON m.id = pi.medicine_id
     WHERE pi.medical_record_id = ?
     ORDER BY pi.id ASC`,
    [record.id],
  );

  return { record, prescriptions };
}

export async function lockAppointmentForExamination(
  connection: PoolConnection,
  appointmentId: number,
): Promise<LockedExaminationAppointmentRow | null> {
  const [rows] = await connection.execute<LockedExaminationAppointmentRow[]>(
    `SELECT id, patient_id, doctor_id, specialty_id, appointment_date, time_slot, status
     FROM appointments
     WHERE id = ?
     FOR UPDATE`,
    [appointmentId],
  );
  return rows[0] ?? null;
}

export async function findExistingActiveMedicineIdsInTx(
  connection: PoolConnection,
  medicineIds: number[],
): Promise<Set<number>> {
  if (medicineIds.length === 0) return new Set();
  const placeholders = medicineIds.map(() => '?').join(', ');
  const [rows] = await connection.execute<ActiveMedicineIdRow[]>(
    `SELECT id FROM medicines WHERE id IN (${placeholders}) AND is_active = TRUE`,
    medicineIds,
  );
  return new Set(rows.map((r) => r.id));
}

export async function insertMedicalRecordInTx(
  connection: PoolConnection,
  data: {
    appointmentId: number;
    diagnosis: string;
    notes: string | null;
    followUpDate: string | null;
  },
): Promise<number> {
  const [res] = await connection.execute<ResultSetHeader>(
    `INSERT INTO medical_records (appointment_id, diagnosis, notes, follow_up_date)
     VALUES (?, ?, ?, ?)`,
    [data.appointmentId, data.diagnosis, data.notes, data.followUpDate],
  );
  return res.insertId;
}

export async function insertPrescriptionItemsInTx(
  connection: PoolConnection,
  medicalRecordId: number,
  items: Array<{ medicine_id: number; quantity: number; dosage_instruction: string }>,
): Promise<void> {
  if (items.length === 0) return;
  const placeholders = items.map(() => '(?, ?, ?, ?)').join(', ');
  const values: SqlParam[] = [];
  for (const item of items) {
    values.push(medicalRecordId, item.medicine_id, item.quantity, item.dosage_instruction);
  }
  await connection.execute(
    `INSERT INTO prescription_items (medical_record_id, medicine_id, quantity, dosage_instruction)
     VALUES ${placeholders}`,
    values,
  );
}

export async function insertUnpaidInvoiceInTx(
  connection: PoolConnection,
  data: {
    invoiceCode: string;
    appointmentId: number;
    patientId: number;
    amount: number;
  },
): Promise<number> {
  const [res] = await connection.execute<ResultSetHeader>(
    `INSERT INTO invoices
       (invoice_code, appointment_id, patient_id, amount, payment_method, payment_status)
     VALUES (?, ?, ?, ?, NULL, 'UNPAID')`,
    [data.invoiceCode, data.appointmentId, data.patientId, data.amount],
  );
  return res.insertId;
}

export async function markAppointmentCompletedInTx(
  connection: PoolConnection,
  appointmentId: number,
): Promise<void> {
  await connection.execute(
    `UPDATE appointments SET status = 'COMPLETED' WHERE id = ?`,
    [appointmentId],
  );
}

export { withTransaction };
