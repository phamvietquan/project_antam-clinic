import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import {
  AdminStatsQuery,
  ListAdminInvoicesQuery,
  ListMyInvoicesQuery,
} from './invoices.schema';
import * as invoicesService from './invoices.service';

export async function listMyInvoices(req: Request, res: Response): Promise<Response> {
  const patientId = req.user!.userId;
  const data = await invoicesService.listMyInvoices(
    patientId,
    req.query as unknown as ListMyInvoicesQuery,
  );
  return sendSuccess(res, data, 'Lấy danh sách hóa đơn tiền khám thành công');
}

export async function getInvoiceDetail(req: Request, res: Response): Promise<Response> {
  const invoiceId = Number(req.params.id);
  const data = await invoicesService.getInvoiceDetail(invoiceId, {
    userId: req.user!.userId,
    role: req.user!.role,
  });
  return sendSuccess(res, data, 'Lấy chi tiết hóa đơn thành công');
}

export async function createPayosLink(req: Request, res: Response): Promise<Response> {
  const invoiceId = Number(req.params.id);
  const data = await invoicesService.createOrGetPayosLink(invoiceId, {
    userId: req.user!.userId,
    role: req.user!.role,
  });
  return sendSuccess(
    res,
    data,
    data.reused
      ? 'Lấy lại mã QR thanh toán PayOS thành công'
      : 'Tạo link và mã QR thanh toán PayOS thành công',
  );
}

export async function handlePayosWebhook(req: Request, res: Response): Promise<Response> {
  const data = await invoicesService.handlePayosWebhook(req.body);
  return sendSuccess(res, data, 'Đã tiếp nhận và xử lý Webhook PayOS');
}

export async function listAdminInvoices(req: Request, res: Response): Promise<Response> {
  const data = await invoicesService.listAdminInvoices(
    req.query as unknown as ListAdminInvoicesQuery,
  );
  return sendSuccess(res, data, 'Lấy danh sách hóa đơn phòng khám thành công');
}

export async function payCash(req: Request, res: Response): Promise<Response> {
  const invoiceId = Number(req.params.id);
  const adminUserId = req.user!.userId;
  const data = await invoicesService.payInvoiceByCash(invoiceId, adminUserId);
  return sendSuccess(res, data, 'Xác nhận thu tiền mặt tại quầy thành công');
}

export async function getAdminStats(req: Request, res: Response): Promise<Response> {
  const data = await invoicesService.getAdminStats(req.query as unknown as AdminStatsQuery);
  return sendSuccess(res, data, 'Lấy thống kê tổng quan và doanh thu thành công');
}
