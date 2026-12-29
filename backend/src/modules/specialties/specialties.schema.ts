import { z } from 'zod';

export const idParamSchema = z.object({
  id: z.coerce
    .number({ invalid_type_error: 'ID phải là số nguyên dương' })
    .int('ID phải là số nguyên dương')
    .positive('ID phải là số nguyên dương'),
});

export const booleanQuerySchema = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true')
  .optional();

export const listPublicSpecialtiesQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
});

export const listAdminSpecialtiesQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  isActive: booleanQuerySchema,
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const optionalDescriptionSchema = z.preprocess((val) => {
  if (val === undefined) return undefined;
  if (val === null) return null;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? null : trimmed;
  }
  return val;
}, z.string().max(1000, 'Mô tả chuyên khoa tối đa 1000 ký tự').nullable().optional());

export const createSpecialtyBodySchema = z.object({
  name: z
    .string({ required_error: 'Vui lòng nhập tên chuyên khoa' })
    .trim()
    .min(2, 'Tên chuyên khoa tối thiểu 2 ký tự')
    .max(120, 'Tên chuyên khoa tối đa 120 ký tự'),
  description: optionalDescriptionSchema,
  is_active: z.boolean().optional().default(true),
});

export const updateSpecialtyBodySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Tên chuyên khoa tối thiểu 2 ký tự')
      .max(120, 'Tên chuyên khoa tối đa 120 ký tự')
      .optional(),
    description: optionalDescriptionSchema,
    is_active: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined || data.description !== undefined || data.is_active !== undefined,
    { message: 'Cần cung cấp ít nhất một trường để cập nhật' },
  );

export type ListPublicSpecialtiesQuery = z.infer<typeof listPublicSpecialtiesQuerySchema>;
export type ListAdminSpecialtiesQuery = z.infer<typeof listAdminSpecialtiesQuerySchema>;
export type CreateSpecialtyInput = z.infer<typeof createSpecialtyBodySchema>;
export type UpdateSpecialtyInput = z.infer<typeof updateSpecialtyBodySchema>;
