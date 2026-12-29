import { z } from 'zod';
import { emailSchema, optionalPhoneSchema, passwordSchema } from '../auth/auth.schema';
import { booleanQuerySchema } from '../specialties/specialties.schema';
import {
  optionalAddressSchema,
  optionalDateOfBirthSchema,
  optionalGenderSchema,
} from '../users/users.schema';

const optionalBioSchema = z.preprocess((val) => {
  if (val === undefined) return undefined;
  if (val === null) return null;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? null : trimmed;
  }
  return val;
}, z.string().max(2000, 'Giới thiệu chuyên môn tối đa 2000 ký tự').nullable().optional());

export const listPublicDoctorsQuerySchema = z.object({
  specialtyId: z.coerce.number().int().positive().optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export const listAdminDoctorsQuerySchema = z.object({
  specialtyId: z.coerce.number().int().positive().optional(),
  search: z.string().trim().max(120).optional(),
  isAvailable: booleanQuerySchema,
  isActive: booleanQuerySchema,
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const createAdminDoctorBodySchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  full_name: z
    .string({ required_error: 'Vui lòng nhập họ và tên bác sĩ' })
    .trim()
    .min(2, 'Họ và tên tối thiểu 2 ký tự')
    .max(120, 'Họ và tên tối đa 120 ký tự'),
  phone: optionalPhoneSchema,
  gender: optionalGenderSchema,
  date_of_birth: optionalDateOfBirthSchema,
  address: optionalAddressSchema,
  specialty_id: z.coerce
    .number({ required_error: 'Vui lòng chọn chuyên khoa', invalid_type_error: 'Chuyên khoa không hợp lệ' })
    .int('Chuyên khoa không hợp lệ')
    .positive('Chuyên khoa không hợp lệ'),
  experience_years: z.coerce
    .number({ invalid_type_error: 'Số năm kinh nghiệm phải là số nguyên' })
    .int('Số năm kinh nghiệm phải là số nguyên')
    .min(0, 'Số năm kinh nghiệm không được âm')
    .max(70, 'Số năm kinh nghiệm tối đa 70 năm')
    .default(0),
  bio: optionalBioSchema,
  is_available: z.boolean().optional().default(true),
});

export const updateAdminDoctorBodySchema = z
  .object({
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
    specialty_id: z.coerce
      .number({ invalid_type_error: 'Chuyên khoa không hợp lệ' })
      .int('Chuyên khoa không hợp lệ')
      .positive('Chuyên khoa không hợp lệ')
      .optional(),
    experience_years: z.coerce
      .number({ invalid_type_error: 'Số năm kinh nghiệm phải là số nguyên' })
      .int('Số năm kinh nghiệm phải là số nguyên')
      .min(0, 'Số năm kinh nghiệm không được âm')
      .max(70, 'Số năm kinh nghiệm tối đa 70 năm')
      .optional(),
    bio: optionalBioSchema,
    is_available: z.boolean().optional(),
    is_active: z.boolean().optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: 'Cần cung cấp ít nhất một trường để cập nhật',
  });

export const patchAdminDoctorBodySchema = z
  .object({
    is_available: z.boolean().optional(),
    is_active: z.boolean().optional(),
    specialty_id: z.coerce.number().int().positive().optional(),
  })
  .refine(
    (data) =>
      data.is_available !== undefined ||
      data.is_active !== undefined ||
      data.specialty_id !== undefined,
    { message: 'Cần cung cấp trạng thái hoặc chuyên khoa để cập nhật' },
  );

export type ListPublicDoctorsQuery = z.infer<typeof listPublicDoctorsQuerySchema>;
export type ListAdminDoctorsQuery = z.infer<typeof listAdminDoctorsQuerySchema>;
export type CreateAdminDoctorInput = z.infer<typeof createAdminDoctorBodySchema>;
export type UpdateAdminDoctorInput = z.infer<typeof updateAdminDoctorBodySchema>;
export type PatchAdminDoctorInput = z.infer<typeof patchAdminDoctorBodySchema>;
