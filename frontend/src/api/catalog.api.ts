import {
  AdminDoctorItem,
  CreateAdminDoctorPayload,
  CreateMedicinePayload,
  CreateSpecialtyPayload,
  MedicineItem,
  MedicineUnit,
  PaginatedResponse,
  PublicDoctorItem,
  SpecialtyItem,
  UpdateAdminDoctorPayload,
  UpdateMedicinePayload,
  UpdateSpecialtyPayload,
} from '../types/catalog';
import { apiClient, ApiResponse } from './client';

// Public lookups
export async function getPublicSpecialtiesApi(search?: string): Promise<SpecialtyItem[]> {
  const { data } = await apiClient.get<ApiResponse<SpecialtyItem[]>>('/specialties', {
    params: search ? { search } : undefined,
  });
  return data.data;
}

export async function getPublicDoctorsApi(params?: {
  specialtyId?: number;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<PublicDoctorItem>> {
  const { data } = await apiClient.get<ApiResponse<PaginatedResponse<PublicDoctorItem>>>(
    '/doctors',
    { params },
  );
  return data.data;
}

// Admin: Specialties
export async function getAdminSpecialtiesApi(params?: {
  search?: string;
  isActive?: 'true' | 'false';
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<SpecialtyItem>> {
  const { data } = await apiClient.get<ApiResponse<PaginatedResponse<SpecialtyItem>>>(
    '/admin/specialties',
    { params },
  );
  return data.data;
}

export async function createAdminSpecialtyApi(
  payload: CreateSpecialtyPayload,
): Promise<SpecialtyItem> {
  const { data } = await apiClient.post<ApiResponse<SpecialtyItem>>('/admin/specialties', payload);
  return data.data;
}

export async function updateAdminSpecialtyApi(
  id: number,
  payload: UpdateSpecialtyPayload,
): Promise<SpecialtyItem> {
  const { data } = await apiClient.put<ApiResponse<SpecialtyItem>>(
    `/admin/specialties/${id}`,
    payload,
  );
  return data.data;
}

export async function deleteAdminSpecialtyApi(id: number): Promise<{
  message: string;
  mode: 'DELETED' | 'DEACTIVATED';
}> {
  const { data } = await apiClient.delete<
    ApiResponse<{ mode: 'DELETED' | 'DEACTIVATED'; id: number }>
  >(`/admin/specialties/${id}`);
  return { message: data.message, mode: data.data.mode };
}

// Admin: Doctors
export async function getAdminDoctorsApi(params?: {
  search?: string;
  specialtyId?: number;
  isAvailable?: 'true' | 'false';
  isActive?: 'true' | 'false';
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<AdminDoctorItem>> {
  const { data } = await apiClient.get<ApiResponse<PaginatedResponse<AdminDoctorItem>>>(
    '/admin/doctors',
    { params },
  );
  return data.data;
}

export async function createAdminDoctorApi(
  payload: CreateAdminDoctorPayload,
): Promise<AdminDoctorItem> {
  const { data } = await apiClient.post<ApiResponse<AdminDoctorItem>>('/admin/doctors', payload);
  return data.data;
}

export async function updateAdminDoctorApi(
  id: number,
  payload: UpdateAdminDoctorPayload,
): Promise<AdminDoctorItem> {
  const { data } = await apiClient.put<ApiResponse<AdminDoctorItem>>(
    `/admin/doctors/${id}`,
    payload,
  );
  return data.data;
}

export async function patchAdminDoctorApi(
  id: number,
  payload: { is_available?: boolean; is_active?: boolean; specialty_id?: number },
): Promise<AdminDoctorItem> {
  const { data } = await apiClient.patch<ApiResponse<AdminDoctorItem>>(
    `/admin/doctors/${id}`,
    payload,
  );
  return data.data;
}

// Admin: Medicines (reference catalog only - no price, no stock)
export async function getAdminMedicinesApi(params?: {
  search?: string;
  unit?: MedicineUnit;
  isActive?: 'true' | 'false';
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<MedicineItem>> {
  const { data } = await apiClient.get<ApiResponse<PaginatedResponse<MedicineItem>>>(
    '/admin/medicines',
    { params },
  );
  return data.data;
}

export async function createAdminMedicineApi(
  payload: CreateMedicinePayload,
): Promise<MedicineItem> {
  const { data } = await apiClient.post<ApiResponse<MedicineItem>>('/admin/medicines', payload);
  return data.data;
}

export async function updateAdminMedicineApi(
  id: number,
  payload: UpdateMedicinePayload,
): Promise<MedicineItem> {
  const { data } = await apiClient.put<ApiResponse<MedicineItem>>(
    `/admin/medicines/${id}`,
    payload,
  );
  return data.data;
}

export async function deleteAdminMedicineApi(id: number): Promise<{
  message: string;
  mode: 'DELETED' | 'DEACTIVATED';
}> {
  const { data } = await apiClient.delete<
    ApiResponse<{ mode: 'DELETED' | 'DEACTIVATED'; id: number }>
  >(`/admin/medicines/${id}`);
  return { message: data.message, mode: data.data.mode };
}
