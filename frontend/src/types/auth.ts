export type UserRole = 'PATIENT' | 'DOCTOR' | 'ADMIN';
export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export interface DoctorProfile {
  id: number;
  specialty_id: number;
  specialty_name: string | null;
  experience_years: number;
  bio: string | null;
  is_available: boolean;
}

export interface UserProfile {
  id: number;
  email: string;
  full_name: string;
  phone: string | null;
  gender: Gender | null;
  date_of_birth: string | null;
  address: string | null;
  avatar_url: string | null;
  role: UserRole;
  has_password: boolean;
  needs_phone: boolean;
  created_at: string;
  doctor_profile?: DoctorProfile;
}

export interface AuthTokenResponse {
  accessToken: string;
  refreshToken: string;
  user: UserProfile;
}

export interface RegisterPayload {
  email: string;
  password: string;
  full_name: string;
  phone?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  full_name: string;
  phone?: string | null;
  gender?: Gender | null;
  date_of_birth?: string | null;
  address?: string | null;
}

export interface UpdateDoctorProfilePayload {
  full_name?: string;
  phone?: string | null;
  gender?: Gender | null;
  date_of_birth?: string | null;
  address?: string | null;
  experience_years?: number;
  bio?: string | null;
}
