import { PaginatedResponse } from '../types/catalog';
import {
  AdminStatsResult,
  InvoiceItem,
  PaymentMethod,
  PaymentStatus,
  PayosLinkResult,
} from '../types/invoice';
import { apiClient, ApiResponse } from './client';

export async function getMyInvoicesApi(params?: {
  status?: PaymentStatus;
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<InvoiceItem>> {
  const { data } = await apiClient.get<ApiResponse<PaginatedResponse<InvoiceItem>>>(
    '/invoices/my',
    { params },
  );
  return data.data;
}

export async function getInvoiceDetailApi(invoiceId: number): Promise<InvoiceItem> {
  const { data } = await apiClient.get<ApiResponse<InvoiceItem>>(`/invoices/${invoiceId}`);
  return data.data;
}

export async function createPayosLinkApi(invoiceId: number): Promise<PayosLinkResult> {
  const { data } = await apiClient.post<ApiResponse<PayosLinkResult>>(
    `/invoices/${invoiceId}/payos-link`,
  );
  return data.data;
}

export async function getAdminInvoicesApi(params?: {
  status?: PaymentStatus;
  paymentMethod?: PaymentMethod;
  search?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<InvoiceItem>> {
  const { data } = await apiClient.get<ApiResponse<PaginatedResponse<InvoiceItem>>>(
    '/admin/invoices',
    { params },
  );
  return data.data;
}

export async function payInvoiceCashApi(invoiceId: number): Promise<InvoiceItem> {
  const { data } = await apiClient.post<ApiResponse<InvoiceItem>>(
    `/admin/invoices/${invoiceId}/pay-cash`,
  );
  return data.data;
}

export async function getAdminStatsApi(params?: {
  from?: string;
  to?: string;
}): Promise<AdminStatsResult> {
  const { data } = await apiClient.get<ApiResponse<AdminStatsResult>>('/admin/stats', { params });
  return data.data;
}
