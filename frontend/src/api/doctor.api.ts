import { AppointmentStatus } from '../types/appointment';
import { MedicineItem, PaginatedResponse } from '../types/catalog';
import {
  DoctorAppointmentDetail,
  DoctorAppointmentItem,
  DoctorDashboardStats,
  ExamineAppointmentPayload,
} from '../types/examination';
import { apiClient, ApiResponse } from './client';

export async function getDoctorDashboardApi(): Promise<DoctorDashboardStats> {
  const { data } = await apiClient.get<ApiResponse<DoctorDashboardStats>>('/doctor/dashboard');
  return data.data;
}

export async function getDoctorAppointmentsApi(params?: {
  date?: string;
  status?: AppointmentStatus;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<DoctorAppointmentItem>> {
  const { data } = await apiClient.get<ApiResponse<PaginatedResponse<DoctorAppointmentItem>>>(
    '/doctor/appointments',
    { params },
  );
  return data.data;
}

export async function getDoctorAppointmentDetailApi(
  appointmentId: number,
): Promise<DoctorAppointmentDetail> {
  const { data } = await apiClient.get<ApiResponse<DoctorAppointmentDetail>>(
    `/doctor/appointments/${appointmentId}`,
  );
  return data.data;
}

export async function examineAppointmentApi(
  appointmentId: number,
  payload: ExamineAppointmentPayload,
): Promise<{ detail: DoctorAppointmentDetail; message: string }> {
  const { data } = await apiClient.post<ApiResponse<DoctorAppointmentDetail>>(
    `/doctor/appointments/${appointmentId}/examine`,
    payload,
  );
  return { detail: data.data, message: data.message };
}

export async function getDoctorMedicinesApi(search?: string): Promise<MedicineItem[]> {
  const { data } = await apiClient.get<ApiResponse<MedicineItem[]>>('/doctor/medicines', {
    params: search ? { search } : undefined,
  });
  return data.data;
}
