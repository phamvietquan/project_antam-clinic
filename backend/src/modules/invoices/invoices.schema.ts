import { z } from 'zod';
import { isValidCalendarDate } from '../appointments/appointments.constants';

export const PAYMENT_STATUSES = ['UNPAID', 'PAID'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = ['CASH', 'PAYOS'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

const optionalDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày lọc phải có định dạng YYYY-MM-DD')
  .refine(isValidCalendarDate, 'Ngày lọc không hợp lệ')
  .optional();

export const listMyInvoicesQuerySchema = z.object({
  status: z.enum(PAYMENT_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const listAdminInvoicesQuerySchema = z.object({
  status: z.enum(PAYMENT_STATUSES).optional(),
  paymentMethod: z.enum(PAYMENT_METHODS).optional(),
  search: z.string().trim().max(120).optional(),
  from: optionalDateSchema,
  to: optionalDateSchema,
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const adminStatsQuerySchema = z
  .object({
    from: optionalDateSchema,
    to: optionalDateSchema,
  })
  .refine(
    (data) => {
      if (data.from && data.to) return data.from <= data.to;
      return true;
    },
    { message: 'Ngày bắt đầu (from) không được lớn hơn ngày kết thúc (to)', path: ['from'] },
  );

export type ListMyInvoicesQuery = z.infer<typeof listMyInvoicesQuerySchema>;
export type ListAdminInvoicesQuery = z.infer<typeof listAdminInvoicesQuerySchema>;
export type AdminStatsQuery = z.infer<typeof adminStatsQuerySchema>;
