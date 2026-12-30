import { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { dbPool, SqlParam, withTransaction } from '../../config/db';
import { ClinicTimeSlot } from '../appointments/appointments.constants';
import { PaymentMethod, PaymentStatus } from './invoices.schema';

export interface InvoiceDetailRow extends RowDataPacket {
  id: number;
  invoice_code: string;
  appointment_id: number;
  patient_id: number;
  patient_name: string;
  patient_email: string;
  patient_phone: string | null;
  specialty_id: number;
  specialty_name: string;
  doctor_id: number | null;
  doctor_name: string | null;
  appointment_date: string;
  time_slot: ClinicTimeSlot;
  amount: string | number;
  payment_method: PaymentMethod | null;
  payment_status: PaymentStatus;
  payos_order_code: string | number | null;
  payos_checkout_url: string | null;
  payos_qr_code: string | null;
  paid_at: Date | null;
  confirmed_by: number | null;
  confirmed_by_name: string | null;
  created_at: Date;
}

export interface LockedInvoiceRow extends RowDataPacket {
  id: number;
  invoice_code: string;
  appointment_id: number;
  patient_id: number;
  amount: string | number;
  payment_method: PaymentMethod | null;
  payment_status: PaymentStatus;
  payos_order_code: string | number | null;
}

export interface RevenueSummaryRow extends RowDataPacket {
  total_revenue: string | number;
  payos_revenue: string | number;
  cash_revenue: string | number;
  paid_invoices_count: number;
}

export interface UnpaidSummaryRow extends RowDataPacket {
  unpaid_invoices_count: number;
  unpaid_total_amount: string | number;
}

export interface OperationalStatsRow extends RowDataPacket {
  pending_appointments_count: number;
  completed_today_count: number;
  confirmed_today_count: number;
  total_completed_in_range: number;
}

export interface DailyRevenueRow extends RowDataPacket {
  date: string;
  revenue: string | number;
  payos_revenue: string | number;
  cash_revenue: string | number;
  paid_count: number;
}

export interface SpecialtyBreakdownRow extends RowDataPacket {
  specialty_id: number;
  specialty_name: string;
  completed_count: number;
  total_appointments: number;
  paid_revenue: string | number;
}

interface CountRow extends RowDataPacket {
  total: number;
}

const INVOICE_DETAIL_SELECT = `
  SELECT
    inv.id,
    inv.invoice_code,
    inv.appointment_id,
    inv.patient_id,
    p.full_name AS patient_name,
    p.email AS patient_email,
    p.phone AS patient_phone,
    a.specialty_id,
    s.name AS specialty_name,
    a.doctor_id,
    du.full_name AS doctor_name,
    a.appointment_date,
    a.time_slot,
    inv.amount,
    inv.payment_method,
    inv.payment_status,
    inv.payos_order_code,
    inv.payos_checkout_url,
    inv.payos_qr_code,
    inv.paid_at,
    inv.confirmed_by,
    adm.full_name AS confirmed_by_name,
    inv.created_at
  FROM invoices inv
  INNER JOIN appointments a ON a.id = inv.appointment_id
  INNER JOIN users p ON p.id = inv.patient_id
  INNER JOIN specialties s ON s.id = a.specialty_id
  LEFT JOIN doctors d ON d.id = a.doctor_id
  LEFT JOIN users du ON du.id = d.user_id
  LEFT JOIN users adm ON adm.id = inv.confirmed_by
`;

export async function findInvoiceById(invoiceId: number): Promise<InvoiceDetailRow | null> {
  const [rows] = await dbPool.execute<InvoiceDetailRow[]>(
    `${INVOICE_DETAIL_SELECT} WHERE inv.id = ? LIMIT 1`,
    [invoiceId],
  );
  return rows[0] ?? null;
}

export async function findInvoicesByPatient(params: {
  patientId: number;
  status?: PaymentStatus;
  page: number;
  limit: number;
}): Promise<{ rows: InvoiceDetailRow[]; total: number }> {
  const conditions: string[] = ['inv.patient_id = ?'];
  const values: SqlParam[] = [params.patientId];

  if (params.status) {
    conditions.push('inv.payment_status = ?');
    values.push(params.status);
  }

  const whereClause = conditions.join(' AND ');

  const [countRows] = await dbPool.execute<CountRow[]>(
    `SELECT COUNT(*) AS total FROM invoices inv WHERE ${whereClause}`,
    values,
  );
  const total = Number(countRows[0]?.total ?? 0);

  const offset = (params.page - 1) * params.limit;
  const [rows] = await dbPool.execute<InvoiceDetailRow[]>(
    `${INVOICE_DETAIL_SELECT}
     WHERE ${whereClause}
     ORDER BY FIELD(inv.payment_status, 'UNPAID', 'PAID'), inv.created_at DESC, inv.id DESC
     LIMIT ${params.limit} OFFSET ${offset}`,
    values,
  );

  return { rows, total };
}

export async function findAdminInvoices(params: {
  status?: PaymentStatus;
  paymentMethod?: PaymentMethod;
  search?: string;
  from?: string;
  to?: string;
  page: number;
  limit: number;
}): Promise<{ rows: InvoiceDetailRow[]; total: number }> {
  const conditions: string[] = ['1 = 1'];
  const values: SqlParam[] = [];

  if (params.status) {
    conditions.push('inv.payment_status = ?');
    values.push(params.status);
  }

  if (params.paymentMethod) {
    conditions.push('inv.payment_method = ?');
    values.push(params.paymentMethod);
  }

  if (params.from) {
    conditions.push('DATE(inv.created_at) >= ?');
    values.push(params.from);
  }

  if (params.to) {
    conditions.push('DATE(inv.created_at) <= ?');
    values.push(params.to);
  }

  if (params.search) {
    conditions.push(
      '(inv.invoice_code LIKE ? OR p.full_name LIKE ? OR p.phone LIKE ? OR p.email LIKE ?)',
    );
    const like = `%${params.search}%`;
    values.push(like, like, like, like);
  }

  const whereClause = conditions.join(' AND ');

  const [countRows] = await dbPool.execute<CountRow[]>(
    `SELECT COUNT(*) AS total
     FROM invoices inv
     INNER JOIN users p ON p.id = inv.patient_id
     WHERE ${whereClause}`,
    values,
  );
  const total = Number(countRows[0]?.total ?? 0);

  const offset = (params.page - 1) * params.limit;
  const [rows] = await dbPool.execute<InvoiceDetailRow[]>(
    `${INVOICE_DETAIL_SELECT}
     WHERE ${whereClause}
     ORDER BY FIELD(inv.payment_status, 'UNPAID', 'PAID'), inv.created_at DESC, inv.id DESC
     LIMIT ${params.limit} OFFSET ${offset}`,
    values,
  );

  return { rows, total };
}

export async function savePayosLinkInfo(
  invoiceId: number,
  data: {
    orderCode: number;
    checkoutUrl: string;
    qrCode: string;
  },
): Promise<void> {
  await dbPool.execute(
    `UPDATE invoices
     SET payos_order_code = ?, payos_checkout_url = ?, payos_qr_code = ?
     WHERE id = ? AND payment_status = 'UNPAID'`,
    [data.orderCode, data.checkoutUrl, data.qrCode, invoiceId],
  );
}

export async function lockInvoiceByIdForUpdate(
  connection: PoolConnection,
  invoiceId: number,
): Promise<LockedInvoiceRow | null> {
  const [rows] = await connection.execute<LockedInvoiceRow[]>(
    `SELECT id, invoice_code, appointment_id, patient_id, amount, payment_method, payment_status, payos_order_code
     FROM invoices
     WHERE id = ?
     FOR UPDATE`,
    [invoiceId],
  );
  return rows[0] ?? null;
}

export async function lockInvoiceByOrderCodeForUpdate(
  connection: PoolConnection,
  orderCode: number,
): Promise<LockedInvoiceRow | null> {
  const [rows] = await connection.execute<LockedInvoiceRow[]>(
    `SELECT id, invoice_code, appointment_id, patient_id, amount, payment_method, payment_status, payos_order_code
     FROM invoices
     WHERE payos_order_code = ?
     FOR UPDATE`,
    [orderCode],
  );
  return rows[0] ?? null;
}

export async function markInvoicePaidInTx(
  connection: PoolConnection,
  invoiceId: number,
  data: {
    paymentMethod: PaymentMethod;
    confirmedBy: number | null;
  },
): Promise<void> {
  await connection.execute(
    `UPDATE invoices
     SET payment_status = 'PAID',
         payment_method = ?,
         paid_at = NOW(),
         confirmed_by = ?
     WHERE id = ?`,
    [data.paymentMethod, data.confirmedBy, invoiceId],
  );
}

export async function getRevenueSummaryInRange(
  from: string,
  to: string,
): Promise<RevenueSummaryRow> {
  const [rows] = await dbPool.execute<RevenueSummaryRow[]>(
    `SELECT
       COALESCE(SUM(amount), 0) AS total_revenue,
       COALESCE(SUM(CASE WHEN payment_method = 'PAYOS' THEN amount ELSE 0 END), 0) AS payos_revenue,
       COALESCE(SUM(CASE WHEN payment_method = 'CASH' THEN amount ELSE 0 END), 0) AS cash_revenue,
       COUNT(*) AS paid_invoices_count
     FROM invoices
     WHERE payment_status = 'PAID'
       AND DATE(paid_at) BETWEEN ? AND ?`,
    [from, to],
  );
  return (
    rows[0] ??
    ({
      total_revenue: 0,
      payos_revenue: 0,
      cash_revenue: 0,
      paid_invoices_count: 0,
    } as RevenueSummaryRow)
  );
}

export async function getUnpaidSummary(): Promise<UnpaidSummaryRow> {
  const [rows] = await dbPool.execute<UnpaidSummaryRow[]>(
    `SELECT
       COUNT(*) AS unpaid_invoices_count,
       COALESCE(SUM(amount), 0) AS unpaid_total_amount
     FROM invoices
     WHERE payment_status = 'UNPAID'`,
  );
  return (
    rows[0] ??
    ({
      unpaid_invoices_count: 0,
      unpaid_total_amount: 0,
    } as UnpaidSummaryRow)
  );
}

export async function getOperationalStats(
  todayStr: string,
  from: string,
  to: string,
): Promise<OperationalStatsRow> {
  const [rows] = await dbPool.execute<OperationalStatsRow[]>(
    `SELECT
       COALESCE(SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END), 0) AS pending_appointments_count,
       COALESCE(SUM(CASE WHEN appointment_date = ? AND status = 'COMPLETED' THEN 1 ELSE 0 END), 0) AS completed_today_count,
       COALESCE(SUM(CASE WHEN appointment_date = ? AND status = 'CONFIRMED' THEN 1 ELSE 0 END), 0) AS confirmed_today_count,
       COALESCE(SUM(CASE WHEN appointment_date BETWEEN ? AND ? AND status = 'COMPLETED' THEN 1 ELSE 0 END), 0) AS total_completed_in_range
     FROM appointments`,
    [todayStr, todayStr, from, to],
  );
  return (
    rows[0] ??
    ({
      pending_appointments_count: 0,
      completed_today_count: 0,
      confirmed_today_count: 0,
      total_completed_in_range: 0,
    } as OperationalStatsRow)
  );
}

export async function getDailyRevenueSeries(
  from: string,
  to: string,
): Promise<DailyRevenueRow[]> {
  const [rows] = await dbPool.execute<DailyRevenueRow[]>(
    `SELECT
       DATE_FORMAT(paid_at, '%Y-%m-%d') AS date,
       COALESCE(SUM(amount), 0) AS revenue,
       COALESCE(SUM(CASE WHEN payment_method = 'PAYOS' THEN amount ELSE 0 END), 0) AS payos_revenue,
       COALESCE(SUM(CASE WHEN payment_method = 'CASH' THEN amount ELSE 0 END), 0) AS cash_revenue,
       COUNT(*) AS paid_count
     FROM invoices
     WHERE payment_status = 'PAID'
       AND DATE(paid_at) BETWEEN ? AND ?
     GROUP BY DATE_FORMAT(paid_at, '%Y-%m-%d')
     ORDER BY date ASC`,
    [from, to],
  );
  return rows;
}

export async function getSpecialtyBreakdown(
  from: string,
  to: string,
): Promise<SpecialtyBreakdownRow[]> {
  const [rows] = await dbPool.execute<SpecialtyBreakdownRow[]>(
    `SELECT
       s.id AS specialty_id,
       s.name AS specialty_name,
       COALESCE(SUM(CASE WHEN a.status = 'COMPLETED' AND a.appointment_date BETWEEN ? AND ? THEN 1 ELSE 0 END), 0) AS completed_count,
       COALESCE(SUM(CASE WHEN a.appointment_date BETWEEN ? AND ? AND a.status IN ('PENDING', 'CONFIRMED', 'COMPLETED') THEN 1 ELSE 0 END), 0) AS total_appointments,
       COALESCE(SUM(CASE WHEN inv.payment_status = 'PAID' AND DATE(inv.paid_at) BETWEEN ? AND ? THEN inv.amount ELSE 0 END), 0) AS paid_revenue
     FROM specialties s
     LEFT JOIN appointments a ON a.specialty_id = s.id
     LEFT JOIN invoices inv ON inv.appointment_id = a.id
     GROUP BY s.id, s.name
     ORDER BY completed_count DESC, total_appointments DESC, s.id ASC`,
    [from, to, from, to, from, to],
  );
  return rows;
}

export { withTransaction };
