import bcrypt from 'bcryptjs';
import { Gender } from '../../types/auth';
import { AppError } from '../../utils/AppError';
import * as authRepo from '../auth/auth.repository';
import * as specialtiesRepo from '../specialties/specialties.repository';
import * as doctorsRepo from './doctors.repository';
import {
  CreateAdminDoctorInput,
  ListAdminDoctorsQuery,
  ListPublicDoctorsQuery,
  PatchAdminDoctorInput,
  UpdateAdminDoctorInput,
} from './doctors.schema';

const BCRYPT_SALT_ROUNDS = 10;

export interface PublicDoctorItem {
  id: number;
  full_name: string;
  avatar_url: string | null;
  specialty_id: number;
  specialty_name: string;
  experience_years: number;
  bio: string | null;
  is_available: boolean;
}

export interface AdminDoctorItem {
  id: number;
  user_id: number;
  email: string;
  full_name: string;
  phone: string | null;
  gender: Gender | null;
  date_of_birth: string | null;
  address: string | null;
  avatar_url: string | null;
  is_active: boolean;
  specialty_id: number;
  specialty_name: string;
  experience_years: number;
  bio: string | null;
  is_available: boolean;
  created_at: Date;
}

function mapPublicDoctor(row: doctorsRepo.DoctorDetailRow): PublicDoctorItem {
  return {
    id: row.id,
    full_name: row.full_name,
    avatar_url: row.avatar_url,
    specialty_id: row.specialty_id,
    specialty_name: row.specialty_name,
    experience_years: Number(row.experience_years ?? 0),
    bio: row.bio,
    is_available: Boolean(row.is_available),
  };
}

function mapAdminDoctor(row: doctorsRepo.DoctorDetailRow): AdminDoctorItem {
  return {
    id: row.id,
    user_id: row.user_id,
    email: row.email,
    full_name: row.full_name,
    phone: row.phone,
    gender: row.gender,
    date_of_birth: row.date_of_birth,
    address: row.address,
    avatar_url: row.avatar_url,
    is_active: Boolean(row.is_active),
    specialty_id: row.specialty_id,
    specialty_name: row.specialty_name,
    experience_years: Number(row.experience_years ?? 0),
    bio: row.bio,
    is_available: Boolean(row.is_available),
    created_at: row.created_at,
  };
}

export async function listPublicDoctors(query: ListPublicDoctorsQuery): Promise<{
  items: PublicDoctorItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}> {
  const { rows, total } = await doctorsRepo.findPublicDoctors(query);
  return {
    items: rows.map(mapPublicDoctor),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function listAdminDoctors(query: ListAdminDoctorsQuery): Promise<{
  items: AdminDoctorItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}> {
  const { rows, total } = await doctorsRepo.findAdminDoctors(query);
  return {
    items: rows.map(mapAdminDoctor),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function createAdminDoctor(input: CreateAdminDoctorInput): Promise<AdminDoctorItem> {
  const [existingEmail, specialty] = await Promise.all([
    authRepo.findUserByEmail(input.email),
    specialtiesRepo.findSpecialtyById(input.specialty_id),
  ]);

  if (existingEmail) {
    throw new AppError(409, 'Email này đã tồn tại trong hệ thống');
  }

  if (!specialty) {
    throw new AppError(400, 'Chuyên khoa được chọn không tồn tại');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

  const newDoctorId = await doctorsRepo.createDoctorWithTransaction({
    email: input.email,
    passwordHash,
    fullName: input.full_name,
    phone: input.phone ?? null,
    gender: input.gender ?? null,
    dateOfBirth: input.date_of_birth ?? null,
    address: input.address ?? null,
    specialtyId: input.specialty_id,
    experienceYears: input.experience_years ?? 0,
    bio: input.bio ?? null,
    isAvailable: input.is_available ?? true,
  });

  const created = await doctorsRepo.findDoctorById(newDoctorId);
  if (!created) {
    throw new AppError(500, 'Không thể tải thông tin bác sĩ vừa tạo');
  }

  return mapAdminDoctor(created);
}

export async function updateAdminDoctor(
  doctorId: number,
  input: UpdateAdminDoctorInput | PatchAdminDoctorInput,
): Promise<AdminDoctorItem> {
  const existing = await doctorsRepo.findDoctorById(doctorId);
  if (!existing) {
    throw new AppError(404, 'Không tìm thấy bác sĩ');
  }

  if (input.specialty_id !== undefined) {
    const specialty = await specialtiesRepo.findSpecialtyById(input.specialty_id);
    if (!specialty) {
      throw new AppError(400, 'Chuyên khoa được chọn không tồn tại');
    }
  }

  await doctorsRepo.updateDoctorWithTransaction(doctorId, existing.user_id, input);

  const updated = await doctorsRepo.findDoctorById(doctorId);
  if (!updated) {
    throw new AppError(404, 'Không tìm thấy bác sĩ sau khi cập nhật');
  }

  return mapAdminDoctor(updated);
}
