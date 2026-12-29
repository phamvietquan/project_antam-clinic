import { AppError } from '../../utils/AppError';
import * as specialtiesRepo from './specialties.repository';
import {
  CreateSpecialtyInput,
  ListAdminSpecialtiesQuery,
  ListPublicSpecialtiesQuery,
  UpdateSpecialtyInput,
} from './specialties.schema';

export interface SpecialtyItem {
  id: number;
  name: string;
  description: string | null;
  is_active: boolean;
  doctor_count: number;
  appointment_count: number;
  created_at: Date;
}

function mapSpecialtyRow(row: specialtiesRepo.SpecialtyRow): SpecialtyItem {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    is_active: Boolean(row.is_active),
    doctor_count: Number(row.doctor_count ?? 0),
    appointment_count: Number(row.appointment_count ?? 0),
    created_at: row.created_at,
  };
}

export async function listPublicSpecialties(
  query: ListPublicSpecialtiesQuery,
): Promise<SpecialtyItem[]> {
  const rows = await specialtiesRepo.findActiveSpecialties(query.search);
  return rows.map(mapSpecialtyRow);
}

export async function listAdminSpecialties(query: ListAdminSpecialtiesQuery): Promise<{
  items: SpecialtyItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}> {
  const { rows, total } = await specialtiesRepo.findAdminSpecialties(query);
  return {
    items: rows.map(mapSpecialtyRow),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function createSpecialty(input: CreateSpecialtyInput): Promise<SpecialtyItem> {
  const existing = await specialtiesRepo.findSpecialtyByName(input.name);
  if (existing) {
    throw new AppError(409, 'Tên chuyên khoa đã tồn tại');
  }

  const newId = await specialtiesRepo.createSpecialty({
    name: input.name,
    description: input.description ?? null,
    is_active: input.is_active ?? true,
  });

  const created = await specialtiesRepo.findSpecialtyById(newId);
  if (!created) {
    throw new AppError(500, 'Không thể tạo chuyên khoa');
  }
  return mapSpecialtyRow(created);
}

export async function updateSpecialty(
  id: number,
  input: UpdateSpecialtyInput,
): Promise<SpecialtyItem> {
  const existing = await specialtiesRepo.findSpecialtyById(id);
  if (!existing) {
    throw new AppError(404, 'Không tìm thấy chuyên khoa');
  }

  if (input.name !== undefined) {
    const duplicate = await specialtiesRepo.findSpecialtyByName(input.name, id);
    if (duplicate) {
      throw new AppError(409, 'Tên chuyên khoa đã tồn tại');
    }
  }

  await specialtiesRepo.updateSpecialty(id, input);
  const updated = await specialtiesRepo.findSpecialtyById(id);
  if (!updated) {
    throw new AppError(404, 'Không tìm thấy chuyên khoa sau khi cập nhật');
  }
  return mapSpecialtyRow(updated);
}

export async function deleteSpecialty(id: number): Promise<{
  mode: 'DELETED' | 'DEACTIVATED';
  id: number;
  specialty?: SpecialtyItem;
  message: string;
}> {
  const existing = await specialtiesRepo.findSpecialtyById(id);
  if (!existing) {
    throw new AppError(404, 'Không tìm thấy chuyên khoa');
  }

  const hasRelations =
    Number(existing.doctor_count ?? 0) > 0 || Number(existing.appointment_count ?? 0) > 0;

  if (hasRelations) {
    if (!existing.is_active) {
      throw new AppError(
        409,
        'Không thể xóa vĩnh viễn chuyên khoa đang có bác sĩ hoặc lịch hẹn liên kết',
      );
    }

    await specialtiesRepo.updateSpecialty(id, { is_active: false });
    const updated = await specialtiesRepo.findSpecialtyById(id);
    return {
      mode: 'DEACTIVATED',
      id,
      specialty: updated ? mapSpecialtyRow(updated) : undefined,
      message:
        'Chuyên khoa đã có bác sĩ hoặc lịch hẹn liên kết nên đã được chuyển sang trạng thái ngừng hoạt động thay vì xóa vĩnh viễn.',
    };
  }

  await specialtiesRepo.deleteSpecialtyHard(id);
  return {
    mode: 'DELETED',
    id,
    message: 'Xóa chuyên khoa thành công',
  };
}
