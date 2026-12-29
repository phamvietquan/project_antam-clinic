import { Gender } from './auth';

export const MEDICINE_UNITS = ['Viên', 'Vỉ', 'Gói', 'Ống', 'Hộp', 'Chai'] as const;
export type MedicineUnit = (typeof MEDICINE_UNITS)[number];

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface SpecialtyItem {
  id: number;
  name: string;
  description: string | null;
  is_active: boolean;
  doctor_count: number;
  appointment_count: number;
  created_at: string;
}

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
  created_at: string;
}

export interface MedicineItem {
  id: number;
  name: string;
  unit: MedicineUnit;
  default_dosage: string | null;
  description: string | null;
  is_active: boolean;
  usage_count: number;
  created_at: string;
}

export interface CreateSpecialtyPayload {
  name: string;
  description?: string | null;
  is_active?: boolean;
}

export interface UpdateSpecialtyPayload {
  name?: string;
  description?: string | null;
  is_active?: boolean;
}

export interface CreateAdminDoctorPayload {
  email: string;
  password: string;
  full_name: string;
  phone?: string | null;
  gender?: Gender | null;
  date_of_birth?: string | null;
  address?: string | null;
  specialty_id: number;
  experience_years: number;
  bio?: string | null;
  is_available?: boolean;
}

export interface UpdateAdminDoctorPayload {
  full_name?: string;
  phone?: string | null;
  gender?: Gender | null;
  date_of_birth?: string | null;
  address?: string | null;
  specialty_id?: number;
  experience_years?: number;
  bio?: string | null;
  is_available?: boolean;
  is_active?: boolean;
}

export interface CreateMedicinePayload {
  name: string;
  unit: MedicineUnit;
  default_dosage?: string | null;
  description?: string | null;
  is_active?: boolean;
}

export interface UpdateMedicinePayload {
  name?: string;
  unit?: MedicineUnit;
  default_dosage?: string | null;
  description?: string | null;
  is_active?: boolean;
}
