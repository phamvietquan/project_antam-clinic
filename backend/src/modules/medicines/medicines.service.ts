import { AppError } from '../../utils/AppError';
import * as medicinesRepo from './medicines.repository';
import {
  CreateMedicineInput,
  ListAdminMedicinesQuery,
  ListDoctorMedicinesQuery,
  MedicineUnit,
  UpdateMedicineInput,
} from './medicines.schema';

export interface MedicineItem {
  id: number;
  name: string;
  unit: MedicineUnit;
  default_dosage: string | null;
  description: string | null;
  is_active: boolean;
  usage_count: number;
  created_at: Date;
}

function mapMedicineRow(row: medicinesRepo.MedicineRow): MedicineItem {
  return {
    id: row.id,
    name: row.name,
    unit: row.unit,
    default_dosage: row.default_dosage,
    description: row.description,
    is_active: Boolean(row.is_active),
    usage_count: Number(row.usage_count ?? 0),
    created_at: row.created_at,
  };
}

export async function listDoctorMedicines(query: ListDoctorMedicinesQuery): Promise<MedicineItem[]> {
  const rows = await medicinesRepo.findActiveMedicines(query.search);
  return rows.map(mapMedicineRow);
}

export async function listAdminMedicines(query: ListAdminMedicinesQuery): Promise<{
  items: MedicineItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}> {
  const { rows, total } = await medicinesRepo.findAdminMedicines(query);
  return {
    items: rows.map(mapMedicineRow),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function createMedicine(input: CreateMedicineInput): Promise<MedicineItem> {
  const existing = await medicinesRepo.findMedicineByName(input.name);
  if (existing) {
    throw new AppError(409, 'Tên thuốc đã tồn tại trong danh mục');
  }

  const newId = await medicinesRepo.createMedicine({
    name: input.name,
    unit: input.unit,
    default_dosage: input.default_dosage ?? null,
    description: input.description ?? null,
    is_active: input.is_active ?? true,
  });

  const created = await medicinesRepo.findMedicineById(newId);
  if (!created) {
    throw new AppError(500, 'Không thể tạo thuốc mới');
  }

  return mapMedicineRow(created);
}

export async function updateMedicine(
  id: number,
  input: UpdateMedicineInput,
): Promise<MedicineItem> {
  const existing = await medicinesRepo.findMedicineById(id);
  if (!existing) {
    throw new AppError(404, 'Không tìm thấy thuốc trong danh mục');
  }

  if (input.name !== undefined) {
    const duplicate = await medicinesRepo.findMedicineByName(input.name, id);
    if (duplicate) {
      throw new AppError(409, 'Tên thuốc đã tồn tại trong danh mục');
    }
  }

  await medicinesRepo.updateMedicine(id, input);
  const updated = await medicinesRepo.findMedicineById(id);
  if (!updated) {
    throw new AppError(404, 'Không tìm thấy thuốc sau khi cập nhật');
  }

  return mapMedicineRow(updated);
}

export async function deleteMedicine(id: number): Promise<{
  mode: 'DELETED' | 'DEACTIVATED';
  id: number;
  medicine?: MedicineItem;
  message: string;
}> {
  const existing = await medicinesRepo.findMedicineById(id);
  if (!existing) {
    throw new AppError(404, 'Không tìm thấy thuốc trong danh mục');
  }

  const isUsed = Number(existing.usage_count ?? 0) > 0;
  if (isUsed) {
    if (!existing.is_active) {
      throw new AppError(
        409,
        'Không thể xóa vĩnh viễn thuốc đã được kê trong đơn thuốc điện tử',
      );
    }

    await medicinesRepo.updateMedicine(id, { is_active: false });
    const updated = await medicinesRepo.findMedicineById(id);
    return {
      mode: 'DEACTIVATED',
      id,
      medicine: updated ? mapMedicineRow(updated) : undefined,
      message:
        'Thuốc đã được kê trong đơn thuốc nên đã chuyển sang trạng thái ngừng sử dụng thay vì xóa vĩnh viễn.',
    };
  }

  await medicinesRepo.deleteMedicineHard(id);
  return {
    mode: 'DELETED',
    id,
    message: 'Xóa thuốc khỏi danh mục tham khảo thành công',
  };
}
