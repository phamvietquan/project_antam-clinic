import { z } from 'zod';
import {
  APPOINTMENT_STATUSES,
  isValidCalendarDate,
} from '../appointments/appointments.constants';

const optionalCalendarDateSchema = z.preprocess((val) => {
  if (val === undefined) return undefined;
  if (val === null) return null;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? null : trimmed;
  }
  return val;
}, z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày phải có định dạng YYYY-MM-DD')
  .refine(isValidCalendarDate, 'Ngày không hợp lệ')
  .nullable()
  .optional());

export const listDoctorAppointmentsQuerySchema = z.object({
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày lọc phải có định dạng YYYY-MM-DD')
    .refine(isValidCalendarDate, 'Ngày lọc không hợp lệ')
    .optional(),
  status: z.enum(APPOINTMENT_STATUSES).optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const prescriptionInputItemSchema = z.object({
  medicine_id: z.coerce
    .number({ required_error: 'Vui lòng chọn thuốc', invalid_type_error: 'Mã thuốc không hợp lệ' })
    .int('Mã thuốc không hợp lệ')
    .positive('Mã thuốc không hợp lệ'),
  quantity: z.coerce
    .number({ required_error: 'Vui lòng nhập số lượng', invalid_type_error: 'Số lượng phải là số nguyên dương' })
    .int('Số lượng phải là số nguyên dương')
    .min(1, 'Số lượng thuốc tối thiểu là 1')
    .max(1000, 'Số lượng thuốc tối đa là 1000'),
  dosage_instruction: z
    .string({ required_error: 'Vui lòng nhập hướng dẫn liều dùng' })
    .trim()
    .min(2, 'Hướng dẫn liều dùng tối thiểu 2 ký tự')
    .max(255, 'Hướng dẫn liều dùng tối đa 255 ký tự'),
});

export const examineAppointmentBodySchema = z.object({
  diagnosis: z
    .string({ required_error: 'Vui lòng nhập kết luận chẩn đoán' })
    .trim()
    .min(3, 'Chẩn đoán tối thiểu 3 ký tự')
    .max(2000, 'Chẩn đoán tối đa 2000 ký tự'),
  notes: z.preprocess((val) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      return trimmed === '' ? null : trimmed;
    }
    return val;
  }, z.string().max(2000, 'Lời dặn bác sĩ tối đa 2000 ký tự').nullable().optional()),
  follow_up_date: optionalCalendarDateSchema,
  examination_fee: z.coerce
    .number({ required_error: 'Vui lòng nhập phí khám thực tế', invalid_type_error: 'Phí khám phải là số nguyên không âm' })
    .int('Phí khám phải là số nguyên (VNĐ)')
    .min(0, 'Phí khám không được âm')
    .max(100_000_000, 'Phí khám vượt quá giới hạn hợp lệ'),
  prescriptions: z
    .array(prescriptionInputItemSchema)
    .max(30, 'Đơn thuốc tối đa 30 loại thuốc')
    .default([]),
});

export type ListDoctorAppointmentsQuery = z.infer<typeof listDoctorAppointmentsQuerySchema>;
export type PrescriptionInputItem = z.infer<typeof prescriptionInputItemSchema>;
export type ExamineAppointmentInput = z.infer<typeof examineAppointmentBodySchema>;
