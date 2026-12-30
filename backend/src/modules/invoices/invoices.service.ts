import { Webhook } from '@payos/node';
import { env } from '../../config/env';
import { getPayosClient } from '../../config/payos';
import { UserRole } from '../../types/auth';
import { AppError } from '../../utils/AppError';
import { ClinicTimeSlot, getVietnamNowParts } from '../appointments/appointments.constants';
import * as invoicesRepo from './invoices.repository';
import {
  AdminStatsQuery,
  ListAdminInvoicesQuery,
  ListMyInvoicesQuery,
  PaymentMethod,
  PaymentStatus,
} from './invoices.schema';

export interface InvoiceItem {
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
  amount: number;
  payment_method: PaymentMethod | null;
  payment_status: PaymentStatus;
  payos_order_code: number | null;
  payos_checkout_url: string | null;
  payos_qr_code: string | null;
  paid_at: Date | null;
  confirmed_by: number | null;
  confirmed_by_name: string | null;
  created_at: Date;
}

export interface PayosLinkResult {
  invoice: InvoiceItem;
  order_code: number;
  checkout_url: string;
  qr_code: string;
  reused: boolean;
}

export interface PayosWebhookResult {
  processed: boolean;
  reason: string;
  invoice_id?: number;
  order_code?: number;
}

export interface AdminStatsResult {
  range: { from: string; to: string; today: string };
  revenue: {
    total_revenue: number;
    payos_revenue: number;
    cash_revenue: number;
    paid_invoices_count: number;
  };
  unpaid: {
    unpaid_invoices_count: number;
    unpaid_total_amount: number;
  };
  operations: {
    pending_appointments_count: number;
    completed_today_count: number;
    confirmed_today_count: number;
    total_completed_in_range: number;
  };
  daily_revenue: Array<{
    date: string;
    revenue: number;
    payos_revenue: number;
    cash_revenue: number;
    paid_count: number;
  }>;
  specialty_breakdown: Array<{
    specialty_id: number;
    specialty_name: string;
    completed_count: number;
    total_appointments: number;
    paid_revenue: number;
  }>;
}

function mapInvoiceRow(row: invoicesRepo.InvoiceDetailRow): InvoiceItem {
  return {
    id: row.id,
    invoice_code: row.invoice_code,
    appointment_id: row.appointment_id,
    patient_id: row.patient_id,
    patient_name: row.patient_name,
    patient_email: row.patient_email,
    patient_phone: row.patient_phone,
    specialty_id: row.specialty_id,
    specialty_name: row.specialty_name,
    doctor_id: row.doctor_id,
    doctor_name: row.doctor_name,
    appointment_date: row.appointment_date,
    time_slot: row.time_slot,
    amount: Number(row.amount),
    payment_method: row.payment_method,
    payment_status: row.payment_status,
    payos_order_code: row.payos_order_code !== null ? Number(row.payos_order_code) : null,
    payos_checkout_url: row.payos_checkout_url,
    payos_qr_code: row.payos_qr_code,
    paid_at: row.paid_at,
    confirmed_by: row.confirmed_by,
    confirmed_by_name: row.confirmed_by_name,
    created_at: row.created_at,
  };
}

function getVnDateWithOffset(offsetDays: number): string {
  return getVietnamNowParts(new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000)).dateStr;
}

function generatePayosOrderCode(invoiceId: number, previousOrderCode: number | null): number {
  const candidate = Math.floor(Date.now() / 1000) * 10000 + (invoiceId % 10000);
  if (previousOrderCode !== null && candidate === previousOrderCode) {
    return candidate + 1;
  }
  return candidate;
}

export async function listMyInvoices(
  patientId: number,
  query: ListMyInvoicesQuery,
): Promise<{
  items: InvoiceItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}> {
  const { rows, total } = await invoicesRepo.findInvoicesByPatient({
    patientId,
    status: query.status,
    page: query.page,
    limit: query.limit,
  });

  return {
    items: rows.map(mapInvoiceRow),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getInvoiceDetail(
  invoiceId: number,
  actor: { userId: number; role: UserRole },
): Promise<InvoiceItem> {
  const row = await invoicesRepo.findInvoiceById(invoiceId);
  if (!row) {
    throw new AppError(404, 'Không tìm thấy hóa đơn tiền khám');
  }

  if (actor.role === 'PATIENT' && row.patient_id !== actor.userId) {
    throw new AppError(403, 'Bạn không có quyền xem hóa đơn của bệnh nhân khác');
  }

  return mapInvoiceRow(row);
}

export async function createOrGetPayosLink(
  invoiceId: number,
  actor: { userId: number; role: UserRole },
): Promise<PayosLinkResult> {
  const row = await invoicesRepo.findInvoiceById(invoiceId);
  if (!row) {
    throw new AppError(404, 'Không tìm thấy hóa đơn tiền khám');
  }

  if (actor.role === 'PATIENT' && row.patient_id !== actor.userId) {
    throw new AppError(403, 'Bạn không có quyền tạo link thanh toán cho hóa đơn của người khác');
  }

  if (row.payment_status === 'PAID') {
    throw new AppError(409, 'Hóa đơn này đã được thanh toán');
  }

  const amount = Math.round(Number(row.amount));
  if (amount <= 0) {
    throw new AppError(400, 'Hóa đơn có số tiền 0 VNĐ không cần thanh toán qua PayOS');
  }

  const payos = getPayosClient();

  // Nếu hóa đơn đã có link PayOS trước đó -> kiểm tra trạng thái thực tế trên PayOS
  if (row.payos_order_code !== null && row.payos_checkout_url && row.payos_qr_code) {
    const existingOrderCode = Number(row.payos_order_code);
    try {
      const remoteLink = await payos.paymentRequests.get(existingOrderCode);
      if (remoteLink.status === 'PENDING') {
        return {
          invoice: mapInvoiceRow(row),
          order_code: existingOrderCode,
          checkout_url: row.payos_checkout_url,
          qr_code: row.payos_qr_code,
          reused: true,
        };
      }

      if (remoteLink.status === 'PAID') {
        // Đồng bộ an toàn phòng trường hợp webhook đến trễ
        await invoicesRepo.withTransaction(async (connection) => {
          const locked = await invoicesRepo.lockInvoiceByIdForUpdate(connection, invoiceId);
          if (locked && locked.payment_status === 'UNPAID') {
            await invoicesRepo.markInvoicePaidInTx(connection, invoiceId, {
              paymentMethod: 'PAYOS',
              confirmedBy: null,
            });
          }
        });
        throw new AppError(409, 'Hóa đơn này đã được thanh toán thành công qua PayOS');
      }
    } catch (error) {
      if (error instanceof AppError) throw error;
      // Nếu link cũ hết hạn / không truy vấn được -> tạo mã orderCode mới bên dưới
    }
  }

  const orderCode = generatePayosOrderCode(
    row.id,
    row.payos_order_code !== null ? Number(row.payos_order_code) : null,
  );
  // PayOS giới hạn mô tả chuyển khoản tối đa 25 ký tự
  const description = row.invoice_code.slice(0, 25);

  let paymentLink;
  try {
    paymentLink = await payos.paymentRequests.create({
      orderCode,
      amount,
      description,
      returnUrl: env.PAYOS_RETURN_URL,
      cancelUrl: env.PAYOS_CANCEL_URL,
      buyerName: row.patient_name,
      buyerEmail: row.patient_email,
      buyerPhone: row.patient_phone ?? undefined,
      items: [
        {
          name: `Phi kham ${row.specialty_name}`.slice(0, 100),
          quantity: 1,
          price: amount,
        },
      ],
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Lỗi kết nối PayOS';
    throw new AppError(502, `Không thể khởi tạo link thanh toán PayOS: ${detail}`);
  }

  await invoicesRepo.savePayosLinkInfo(row.id, {
    orderCode: paymentLink.orderCode,
    checkoutUrl: paymentLink.checkoutUrl,
    qrCode: paymentLink.qrCode,
  });

  const updated = await invoicesRepo.findInvoiceById(row.id);
  if (!updated) {
    throw new AppError(500, 'Không thể tải lại thông tin hóa đơn sau khi tạo link PayOS');
  }

  return {
    invoice: mapInvoiceRow(updated),
    order_code: paymentLink.orderCode,
    checkout_url: paymentLink.checkoutUrl,
    qr_code: paymentLink.qrCode,
    reused: false,
  };
}

export async function handlePayosWebhook(rawBody: unknown): Promise<PayosWebhookResult> {
  if (!rawBody || typeof rawBody !== 'object') {
    throw new AppError(400, 'Payload Webhook PayOS không hợp lệ');
  }

  const payos = getPayosClient();
  const webhookPayload = rawBody as Webhook;

  let verifiedData;
  try {
    verifiedData = await payos.webhooks.verify(webhookPayload);
  } catch {
    throw new AppError(400, 'Chữ ký Webhook PayOS không hợp lệ');
  }

  const isSuccessfulPayment = webhookPayload.code === '00' && verifiedData.code === '00';
  if (!isSuccessfulPayment) {
    return {
      processed: false,
      reason: 'PAYMENT_NOT_SUCCESSFUL',
      order_code: verifiedData.orderCode,
    };
  }

  const result = await invoicesRepo.withTransaction<PayosWebhookResult>(async (connection) => {
    const locked = await invoicesRepo.lockInvoiceByOrderCodeForUpdate(
      connection,
      verifiedData.orderCode,
    );

    if (!locked) {
      // PayOS gửi giao dịch thử orderCode = 123 khi xác nhận URL webhook trên dashboard
      if (verifiedData.orderCode === 123) {
        return {
          processed: false,
          reason: 'WEBHOOK_TEST_PING',
          order_code: verifiedData.orderCode,
        };
      }
      return {
        processed: false,
        reason: 'INVOICE_NOT_FOUND',
        order_code: verifiedData.orderCode,
      };
    }

    // Idempotency: nếu đã PAID thì trả 200 OK ngay, không xử lý lại
    if (locked.payment_status === 'PAID') {
      return {
        processed: false,
        reason: 'ALREADY_PAID',
        invoice_id: locked.id,
        order_code: verifiedData.orderCode,
      };
    }

    if (Number(verifiedData.amount) < Number(locked.amount)) {
      return {
        processed: false,
        reason: 'UNDERPAID_AMOUNT',
        invoice_id: locked.id,
        order_code: verifiedData.orderCode,
      };
    }

    await invoicesRepo.markInvoicePaidInTx(connection, locked.id, {
      paymentMethod: 'PAYOS',
      confirmedBy: null,
    });

    return {
      processed: true,
      reason: 'MARKED_PAID',
      invoice_id: locked.id,
      order_code: verifiedData.orderCode,
    };
  });

  return result;
}

export async function listAdminInvoices(query: ListAdminInvoicesQuery): Promise<{
  items: InvoiceItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}> {
  const { rows, total } = await invoicesRepo.findAdminInvoices({
    status: query.status,
    paymentMethod: query.paymentMethod,
    search: query.search,
    from: query.from,
    to: query.to,
    page: query.page,
    limit: query.limit,
  });

  return {
    items: rows.map(mapInvoiceRow),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function payInvoiceByCash(
  invoiceId: number,
  adminUserId: number,
): Promise<InvoiceItem> {
  await invoicesRepo.withTransaction(async (connection) => {
    const locked = await invoicesRepo.lockInvoiceByIdForUpdate(connection, invoiceId);
    if (!locked) {
      throw new AppError(404, 'Không tìm thấy hóa đơn tiền khám');
    }

    if (locked.payment_status === 'PAID') {
      throw new AppError(409, 'Hóa đơn đã được thanh toán');
    }

    await invoicesRepo.markInvoicePaidInTx(connection, invoiceId, {
      paymentMethod: 'CASH',
      confirmedBy: adminUserId,
    });
  });

  const updated = await invoicesRepo.findInvoiceById(invoiceId);
  if (!updated) {
    throw new AppError(404, 'Không tìm thấy hóa đơn sau khi xác nhận thu tiền mặt');
  }

  return mapInvoiceRow(updated);
}

export async function getAdminStats(query: AdminStatsQuery): Promise<AdminStatsResult> {
  const today = getVnDateWithOffset(0);
  const to = query.to ?? today;
  const from = query.from ?? getVnDateWithOffset(-29);

  const [revenueRow, unpaidRow, operationalRow, dailyRows, specialtyRows] = await Promise.all([
    invoicesRepo.getRevenueSummaryInRange(from, to),
    invoicesRepo.getUnpaidSummary(),
    invoicesRepo.getOperationalStats(today, from, to),
    invoicesRepo.getDailyRevenueSeries(from, to),
    invoicesRepo.getSpecialtyBreakdown(from, to),
  ]);

  return {
    range: { from, to, today },
    revenue: {
      total_revenue: Number(revenueRow.total_revenue ?? 0),
      payos_revenue: Number(revenueRow.payos_revenue ?? 0),
      cash_revenue: Number(revenueRow.cash_revenue ?? 0),
      paid_invoices_count: Number(revenueRow.paid_invoices_count ?? 0),
    },
    unpaid: {
      unpaid_invoices_count: Number(unpaidRow.unpaid_invoices_count ?? 0),
      unpaid_total_amount: Number(unpaidRow.unpaid_total_amount ?? 0),
    },
    operations: {
      pending_appointments_count: Number(operationalRow.pending_appointments_count ?? 0),
      completed_today_count: Number(operationalRow.completed_today_count ?? 0),
      confirmed_today_count: Number(operationalRow.confirmed_today_count ?? 0),
      total_completed_in_range: Number(operationalRow.total_completed_in_range ?? 0),
    },
    daily_revenue: dailyRows.map((row) => ({
      date: row.date,
      revenue: Number(row.revenue ?? 0),
      payos_revenue: Number(row.payos_revenue ?? 0),
      cash_revenue: Number(row.cash_revenue ?? 0),
      paid_count: Number(row.paid_count ?? 0),
    })),
    specialty_breakdown: specialtyRows.map((row) => ({
      specialty_id: row.specialty_id,
      specialty_name: row.specialty_name,
      completed_count: Number(row.completed_count ?? 0),
      total_appointments: Number(row.total_appointments ?? 0),
      paid_revenue: Number(row.paid_revenue ?? 0),
    })),
  };
}
