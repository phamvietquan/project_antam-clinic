import { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { dbPool, SqlParam, withTransaction } from '../../config/db';
import { AppointmentStatus, ClinicTimeSlot } from './appointments.constants';

export interface AppointmentDetailRow extends RowDataPacket {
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
  has_medical_record: number | boolean;
  invoice_id: number | null;
  invoice_code: string | null;
  invoice_amount: string | number | null;
  invoice_payment_status: 'UNPAID' | 'PAID' | null;
  created_at: Date;
  updated_at: Date;
}

export interface LockedAppointmentRow extends RowDataPacket {
  id: number;
  patient_id: number;
  specialty_id: number;
  doctor_id: number | null;
  appointment_date: string;
  time_slot: ClinicTimeSlot;
  status: AppointmentStatus;
}

export interface DoctorCheckRow extends RowDataPacket {
  id: number;
  user_id: number;
  specialty_id: number;
  is_available: number | boolean;
  is_active: number | boolean;
  specialty_is_active: number | boolean;
}

export interface AvailableDoctorOptionRow extends RowDataPacket {
  id: number;
  full_name: string;
  specialty_id: number;
  specialty_name: string;
  experience_years: number;
  bio: string | null;
}

interface BookedSlotRow extends RowDataPacket {
  time_slot: string;
}

interface CountRow extends RowDataPacket {
  total: number;
}

const APPOINTMENT_DETAIL_SELECT = `
  SELECT
    a.id,
    a.patient_id,
    p.full_name AS patient_name,
    p.email AS patient_email,
    p.phone AS patient_phone,
    a.specialty_id,
    s.name AS specialty_name,
    a.doctor_id,
    du.full_name AS doctor_name,
    d.experience_years AS doctor_experience_years,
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
  LEFT JOIN doctors d ON d.id = a.doctor_id
  LEFT JOIN users du ON du.id = d.user_id
  LEFT JOIN medical_records mr ON mr.appointment_id = a.id
  LEFT JOIN invoices inv ON inv.appointment_id = a.id
`;

export async function findBookedSlotsByDoctorAndDate(
  doctorId: number,
  appointmentDate: string,
): Promise<string[]> {
  const [rows] = await dbPool.execute<BookedSlotRow[]>(
    `SELECT time_slot
     FROM appointments
     WHERE doctor_id = ?
       AND appointment_date = ?
       AND status IN ('CONFIRMED', 'COMPLETED')`,
    [doctorId, appointmentDate],
  );
  return rows.map((row) => row.time_slot);
}

export async function findAppointmentById(appointmentId: number): Promise<AppointmentDetailRow | null> {
  const [rows] = await dbPool.execute<AppointmentDetailRow[]>(
    `${APPOINTMENT_DETAIL_SELECT} WHERE a.id = ? LIMIT 1`,
    [appointmentId],
  );
  return rows[0] ?? null;
}

export async function hasPatientActiveAppointmentAtSlot(
  patientId: number,
  appointmentDate: string,
  timeSlot: string,
): Promise<boolean> {
  const [rows] = await dbPool.execute<CountRow[]>(
    `SELECT COUNT(*) AS total
     FROM appointments
     WHERE patient_id = ?
       AND appointment_date = ?
       AND time_slot = ?
       AND status IN ('PENDING', 'CONFIRMED')`,
    [patientId, appointmentDate, timeSlot],
  );
  return Number(rows[0]?.total ?? 0) > 0;
}

export async function createAppointment(data: {
  patientId: number;
  specialtyId: number;
  doctorId: number | null;
  appointmentDate: string;
  timeSlot: ClinicTimeSlot;
  symptoms: string;
  status: 'PENDING' | 'CONFIRMED';
}): Promise<number> {
  const [result] = await dbPool.execute<ResultSetHeader>(
    `INSERT INTO appointments
       (patient_id, specialty_id, doctor_id, appointment_date, time_slot, symptoms, status)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      data.patientId,
      data.specialtyId,
      data.doctorId,
      data.appointmentDate,
      data.timeSlot,
      data.symptoms,
      data.status,
    ],
  );
  return result.insertId;
}

export async function findAppointmentsByPatient(params: {
  patientId: number;
  status?: AppointmentStatus;
  page: number;
  limit: number;
}): Promise<{ rows: AppointmentDetailRow[]; total: number }> {
  const conditions: string[] = ['a.patient_id = ?'];
  const values: SqlParam[] = [params.patientId];

  if (params.status) {
    conditions.push('a.status = ?');
    values.push(params.status);
  }

  const whereClause = conditions.join(' AND ');

  const [countRows] = await dbPool.execute<CountRow[]>(
    `SELECT COUNT(*) AS total FROM appointments a WHERE ${whereClause}`,
    values,
  );
  const total = Number(countRows[0]?.total ?? 0);

  const offset = (params.page - 1) * params.limit;
  const [rows] = await dbPool.execute<AppointmentDetailRow[]>(
    `${APPOINTMENT_DETAIL_SELECT}
     WHERE ${whereClause}
     ORDER BY a.created_at DESC, a.id DESC
     LIMIT ${params.limit} OFFSET ${offset}`,
    values,
  );

  return { rows, total };
}

export async function findAdminAppointments(params: {
  status?: AppointmentStatus;
  date?: string;
  specialtyId?: number;
  doctorId?: number;
  search?: string;
  page: number;
  limit: number;
}): Promise<{ rows: AppointmentDetailRow[]; total: number }> {
  const conditions: string[] = ['1 = 1'];
  const values: SqlParam[] = [];

  if (params.status) {
    conditions.push('a.status = ?');
    values.push(params.status);
  }

  if (params.date) {
    conditions.push('a.appointment_date = ?');
    values.push(params.date);
  }

  if (params.specialtyId !== undefined) {
    conditions.push('a.specialty_id = ?');
    values.push(params.specialtyId);
  }

  if (params.doctorId !== undefined) {
    conditions.push('a.doctor_id = ?');
    values.push(params.doctorId);
  }

  if (params.search) {
    conditions.push(
      '(p.full_name LIKE ? OR p.email LIKE ? OR p.phone LIKE ? OR s.name LIKE ? OR du.full_name LIKE ?)',
    );
    const like = `%${params.search}%`;
    values.push(like, like, like, like, like);
  }

  const whereClause = conditions.join(' AND ');

  const [countRows] = await dbPool.execute<CountRow[]>(
    `SELECT COUNT(*) AS total
     FROM appointments a
     INNER JOIN users p ON p.id = a.patient_id
     INNER JOIN specialties s ON s.id = a.specialty_id
     LEFT JOIN doctors d ON d.id = a.doctor_id
     LEFT JOIN users du ON du.id = d.user_id
     WHERE ${whereClause}`,
    values,
  );
  const total = Number(countRows[0]?.total ?? 0);

  const offset = (params.page - 1) * params.limit;
  const orderBy =
    params.status === 'PENDING'
      ? 'a.appointment_date ASC, a.time_slot ASC, a.created_at ASC'
      : 'a.appointment_date DESC, a.time_slot DESC, a.id DESC';

  const [rows] = await dbPool.execute<AppointmentDetailRow[]>(
    `${APPOINTMENT_DETAIL_SELECT}
     WHERE ${whereClause}
     ORDER BY ${orderBy}
     LIMIT ${params.limit} OFFSET ${offset}`,
    values,
  );

  return { rows, total };
}

export async function findAvailableDoctorsForSlot(
  specialtyId: number,
  appointmentDate: string,
  timeSlot: string,
): Promise<AvailableDoctorOptionRow[]> {
  const [rows] = await dbPool.execute<AvailableDoctorOptionRow[]>(
    `SELECT
       d.id,
       u.full_name,
       d.specialty_id,
       s.name AS specialty_name,
       d.experience_years,
       d.bio
     FROM doctors d
     INNER JOIN users u ON u.id = d.user_id
     INNER JOIN specialties s ON s.id = d.specialty_id
     WHERE d.specialty_id = ?
       AND d.is_available = TRUE
       AND u.is_active = TRUE
       AND s.is_active = TRUE
       AND NOT EXISTS (
         SELECT 1
         FROM appointments a
         WHERE a.doctor_id = d.id
           AND a.appointment_date = ?
           AND a.time_slot = ?
           AND a.status IN ('CONFIRMED', 'COMPLETED')
       )
     ORDER BY d.id ASC`,
    [specialtyId, appointmentDate, timeSlot],
  );
  return rows;
}

export async function lockAppointmentForUpdate(
  connection: PoolConnection,
  appointmentId: number,
): Promise<LockedAppointmentRow | null> {
  const [rows] = await connection.execute<LockedAppointmentRow[]>(
    `SELECT id, patient_id, specialty_id, doctor_id, appointment_date, time_slot, status
     FROM appointments
     WHERE id = ?
     FOR UPDATE`,
    [appointmentId],
  );
  return rows[0] ?? null;
}

export async function findDoctorCheckInTx(
  connection: PoolConnection,
  doctorId: number,
): Promise<DoctorCheckRow | null> {
  const [rows] = await connection.execute<DoctorCheckRow[]>(
    `SELECT
       d.id,
       d.user_id,
       d.specialty_id,
       d.is_available,
       u.is_active,
       s.is_active AS specialty_is_active
     FROM doctors d
     INNER JOIN users u ON u.id = d.user_id
     INNER JOIN specialties s ON s.id = d.specialty_id
     WHERE d.id = ?
     LIMIT 1`,
    [doctorId],
  );
  return rows[0] ?? null;
}

export async function updateAppointmentCancelInTx(
  connection: PoolConnection,
  appointmentId: number,
  cancelReason: string | null,
): Promise<void> {
  await connection.execute(
    `UPDATE appointments
     SET status = 'CANCELLED', cancel_reason = ?
     WHERE id = ?`,
    [cancelReason, appointmentId],
  );
}

export async function updateAppointmentAssignDoctorInTx(
  connection: PoolConnection,
  appointmentId: number,
  doctorId: number,
): Promise<void> {
  await connection.execute(
    `UPDATE appointments
     SET doctor_id = ?, status = 'CONFIRMED'
     WHERE id = ?`,
    [doctorId, appointmentId],
  );
}

export { withTransaction };
