import { z } from 'zod';
import { booleanQuerySchema } from '../specialties/specialties.schema';

export const MEDICINE_UNITS = ['Viên', 'Vỉ', 'Gói', 'Ống', 'Hộp', 'Chai'] as const;
export type MedicineUnit = (typeof MEDICINE_UNITS)[number];

const optionalText = (max: number, label: string) =>
  z.preprocess((val) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      return trimmed === '' ? null : trimmed;
    }
    return val;
  }, z.string().max(max, `${label} tối đa ${max} ký tự`).nullable().optional());

export const listDoctorMedicinesQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
});

export const listAdminMedicinesQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  unit: z.enum(MEDICINE_UNITS).optional(),
  isActive: booleanQuerySchema,
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const createMedicineBodySchema = z.object({
  name: z
    .string({ required_error: 'Vui lòng nhập tên thuốc' })
    .trim()
    .min(2, 'Tên thuốc tối thiểu 2 ký tự')
    .max(180, 'Tên thuốc tối đa 180 ký tự'),
  unit: z.enum(MEDICINE_UNITS, {
    errorMap: () => ({
      message: `Đơn vị tính phải thuộc một trong các giá trị: ${MEDICINE_UNITS.join(', ')}`,
    }),
  }),
  default_dosage: optionalText(255, 'Liều dùng gợi ý'),
  description: optionalText(1000, 'Mô tả thuốc'),
  is_active: z.boolean().optional().default(true),
});

export const updateMedicineBodySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Tên thuốc tối thiểu 2 ký tự')
      .max(180, 'Tên thuốc tối đa 180 ký tự')
      .optional(),
    unit: z
      .enum(MEDICINE_UNITS, {
        errorMap: () => ({
          message: `Đơn vị tính phải thuộc một trong các giá trị: ${MEDICINE_UNITS.join(', ')}`,
        }),
      })
      .optional(),
    default_dosage: optionalText(255, 'Liều dùng gợi ý'),
    description: optionalText(1000, 'Mô tả thuốc'),
    is_active: z.boolean().optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: 'Cần cung cấp ít nhất một trường để cập nhật',
  });

export type ListDoctorMedicinesQuery = z.infer<typeof listDoctorMedicinesQuerySchema>;
export type ListAdminMedicinesQuery = z.infer<typeof listAdminMedicinesQuerySchema>;
export type CreateMedicineInput = z.infer<typeof createMedicineBodySchema>;
export type UpdateMedicineInput = z.infer<typeof updateMedicineBodySchema>;
