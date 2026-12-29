import { z } from 'zod';
import { optionalPhoneSchema } from '../auth/auth.schema';

export const optionalDateOfBirthSchema = z.preprocess((val) => {
  if (val === undefined) return undefined;
  if (val === null) return null;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? null : trimmed;
  }
  return val;
}, z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày sinh phải có định dạng YYYY-MM-DD')
  .refine((value) => {
    const [year, month, day] = value.split('-').map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (
      Number.isNaN(parsed.getTime()) ||
      parsed.getUTCFullYear() !== year ||
      parsed.getUTCMonth() !== month - 1 ||
      parsed.getUTCDate() !== day
    ) {
      return false;
    }
    const today = new Date();
    const todayUtc = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
    return parsed <= todayUtc && year >= 1900;
  }, 'Ngày sinh không hợp lệ hoặc nằm trong tương lai')
  .nullable()
  .optional());

export const optionalGenderSchema = z.preprocess((val) => {
  if (val === undefined) return undefined;
  if (val === null || val === '') return null;
  return val;
}, z.enum(['MALE', 'FEMALE', 'OTHER'], {
  errorMap: () => ({ message: 'Giới tính không hợp lệ (MALE, FEMALE hoặc OTHER)' }),
}).nullable().optional());

export const optionalAddressSchema = z.preprocess((val) => {
  if (val === undefined) return undefined;
  if (val === null) return null;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? null : trimmed;
  }
  return val;
}, z.string().max(255, 'Địa chỉ tối đa 255 ký tự').nullable().optional());

export const updateMyProfileBodySchema = z.object({
  full_name: z
    .string({ required_error: 'Vui lòng nhập họ và tên' })
    .trim()
    .min(2, 'Họ và tên tối thiểu 2 ký tự')
    .max(120, 'Họ và tên tối đa 120 ký tự'),
  phone: optionalPhoneSchema,
  gender: optionalGenderSchema,
  date_of_birth: optionalDateOfBirthSchema,
  address: optionalAddressSchema,
});

export const updateDoctorProfileBodySchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, 'Họ và tên tối thiểu 2 ký tự')
    .max(120, 'Họ và tên tối đa 120 ký tự')
    .optional(),
  phone: optionalPhoneSchema,
  gender: optionalGenderSchema,
  date_of_birth: optionalDateOfBirthSchema,
  address: optionalAddressSchema,
  experience_years: z.coerce
    .number({ invalid_type_error: 'Số năm kinh nghiệm phải là số nguyên' })
    .int('Số năm kinh nghiệm phải là số nguyên')
    .min(0, 'Số năm kinh nghiệm không được âm')
    .max(70, 'Số năm kinh nghiệm tối đa 70 năm')
    .optional(),
  bio: z
    .preprocess((val) => {
      if (val === undefined) return undefined;
      if (val === null) return null;
      if (typeof val === 'string') {
        const trimmed = val.trim();
        return trimmed === '' ? null : trimmed;
      }
      return val;
    }, z.string().max(2000, 'Giới thiệu chuyên môn tối đa 2000 ký tự').nullable().optional()),
});

export type UpdateMyProfileInput = z.infer<typeof updateMyProfileBodySchema>;
export type UpdateDoctorProfileInput = z.infer<typeof updateDoctorProfileBodySchema>;
