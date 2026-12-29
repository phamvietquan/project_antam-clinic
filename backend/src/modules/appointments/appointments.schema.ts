import { z } from 'zod';
import {
  APPOINTMENT_STATUSES,
  CLINIC_TIME_SLOTS,
  isValidCalendarDate,
} from './appointments.constants';

const calendarDateSchema = z
  .string({ required_error: 'Vui lòng chọn ngày khám' })
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày khám phải có định dạng YYYY-MM-DD')
  .refine(isValidCalendarDate, 'Ngày khám không hợp lệ');

const optionalCalendarDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày lọc phải có định dạng YYYY-MM-DD')
  .refine(isValidCalendarDate, 'Ngày lọc không hợp lệ')
  .optional();

export const availableSlotsQuerySchema = z.object({
  date: calendarDateSchema,
});

const optionalDoctorIdSchema = z.preprocess((val) => {
  if (val === undefined || val === null || val === '') return null;
  return val;
}, z.coerce
  .number({ invalid_type_error: 'Mã bác sĩ không hợp lệ' })
  .int('Mã bác sĩ không hợp lệ')
  .positive('Mã bác sĩ không hợp lệ')
  .nullable()
  .optional());

export const createAppointmentBodySchema = z.object({
  specialty_id: z.coerce
    .number({ required_error: 'Vui lòng chọn chuyên khoa', invalid_type_error: 'Chuyên khoa không hợp lệ' })
    .int('Chuyên khoa không hợp lệ')
    .positive('Chuyên khoa không hợp lệ'),
  doctor_id: optionalDoctorIdSchema,
  appointment_date: calendarDateSchema,
  time_slot: z.enum(CLINIC_TIME_SLOTS, {
    errorMap: () => ({
      message: `Khung giờ khám không hợp lệ. Chỉ chấp nhận: ${CLINIC_TIME_SLOTS.join(', ')}`,
    }),
  }),
  symptoms: z
    .string({ required_error: 'Vui lòng mô tả triệu chứng hoặc nhu cầu khám' })
    .trim()
    .min(5, 'Mô tả triệu chứng tối thiểu 5 ký tự')
    .max(1000, 'Mô tả triệu chứng tối đa 1000 ký tự'),
});

export const listMyAppointmentsQuerySchema = z.object({
  status: z.enum(APPOINTMENT_STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const cancelAppointmentBodySchema = z.object({
  cancel_reason: z.preprocess((val) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      return trimmed === '' ? null : trimmed;
    }
    return val;
  }, z.string().max(255, 'Lý do hủy tối đa 255 ký tự').nullable().optional()),
});

export const listAdminAppointmentsQuerySchema = z.object({
  status: z.enum(APPOINTMENT_STATUSES).optional(),
  date: optionalCalendarDateSchema,
  specialtyId: z.coerce.number().int().positive().optional(),
  doctorId: z.coerce.number().int().positive().optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const assignDoctorBodySchema = z.object({
  doctor_id: z.coerce
    .number({ required_error: 'Vui lòng chọn bác sĩ phụ trách', invalid_type_error: 'Mã bác sĩ không hợp lệ' })
    .int('Mã bác sĩ không hợp lệ')
    .positive('Mã bác sĩ không hợp lệ'),
});

export type AvailableSlotsQuery = z.infer<typeof availableSlotsQuerySchema>;
export type CreateAppointmentInput = z.infer<typeof createAppointmentBodySchema>;
export type ListMyAppointmentsQuery = z.infer<typeof listMyAppointmentsQuerySchema>;
export type CancelAppointmentInput = z.infer<typeof cancelAppointmentBodySchema>;
export type ListAdminAppointmentsQuery = z.infer<typeof listAdminAppointmentsQuerySchema>;
export type AssignDoctorInput = z.infer<typeof assignDoctorBodySchema>;
