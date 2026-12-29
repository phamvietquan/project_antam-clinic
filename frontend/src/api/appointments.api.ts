import {
  AppointmentAvailableDoctorsResult,
  AppointmentItem,
  AppointmentStatus,
  CreateAppointmentPayload,
  DoctorAvailableSlotsResult,
} from '../types/appointment';
import { PaginatedResponse } from '../types/catalog';
import { AppointmentMedicalRecordResult } from '../types/examination';
import { apiClient, ApiResponse } from './client';

export async function getDoctorAvailableSlotsApi(
  doctorId: number,
  date: string,
): Promise<DoctorAvailableSlotsResult> {
  const { data } = await apiClient.get<ApiResponse<DoctorAvailableSlotsResult>>(
    `/doctors/${doctorId}/available-slots`,
    { params: { date } },
  );
  return data.data;
}

export async function createAppointmentApi(
  payload: CreateAppointmentPayload,
): Promise<{ appointment: AppointmentItem; message: string }> {
  const { data } = await apiClient.post<ApiResponse<AppointmentItem>>('/appointments', payload);
  return { appointment: data.data, message: data.message };
}

export async function getMyAppointmentsApi(params?: {
  status?: AppointmentStatus;
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<AppointmentItem>> {
  const { data } = await apiClient.get<ApiResponse<PaginatedResponse<AppointmentItem>>>(
    '/appointments/my',
    { params },
  );
  return data.data;
}

export async function cancelAppointmentApi(
  appointmentId: number,
  cancelReason?: string | null,
): Promise<AppointmentItem> {
  const { data } = await apiClient.patch<ApiResponse<AppointmentItem>>(
    `/appointments/${appointmentId}/cancel`,
    { cancel_reason: cancelReason ?? null },
  );
  return data.data;
}

export async function getAdminAppointmentsApi(params?: {
  status?: AppointmentStatus;
  date?: string;
  specialtyId?: number;
  doctorId?: number;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<AppointmentItem>> {
  const { data } = await apiClient.get<ApiResponse<PaginatedResponse<AppointmentItem>>>(
    '/admin/appointments',
    { params },
  );
  return data.data;
}

export async function getAvailableDoctorsForAppointmentApi(
  appointmentId: number,
): Promise<AppointmentAvailableDoctorsResult> {
  const { data } = await apiClient.get<ApiResponse<AppointmentAvailableDoctorsResult>>(
    `/admin/appointments/${appointmentId}/available-doctors`,
  );
  return data.data;
}

export async function assignDoctorToAppointmentApi(
  appointmentId: number,
  doctorId: number,
): Promise<AppointmentItem> {
  const { data } = await apiClient.patch<ApiResponse<AppointmentItem>>(
    `/admin/appointments/${appointmentId}/assign-doctor`,
    { doctor_id: doctorId },
  );
  return data.data;
}

export async function getAppointmentRecordApi(
  appointmentId: number,
): Promise<AppointmentMedicalRecordResult> {
  const { data } = await apiClient.get<ApiResponse<AppointmentMedicalRecordResult>>(
    `/appointments/${appointmentId}/record`,
  );
  return data.data;
}
