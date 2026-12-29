import {
  AuthTokenResponse,
  LoginPayload,
  RegisterPayload,
  UpdateDoctorProfilePayload,
  UpdateProfilePayload,
  UserProfile,
} from '../types/auth';
import { apiClient, ApiResponse } from './client';

export async function registerApi(payload: RegisterPayload): Promise<AuthTokenResponse> {
  const { data } = await apiClient.post<ApiResponse<AuthTokenResponse>>('/auth/register', payload);
  return data.data;
}

export async function loginApi(payload: LoginPayload): Promise<AuthTokenResponse> {
  const { data } = await apiClient.post<ApiResponse<AuthTokenResponse>>('/auth/login', payload);
  return data.data;
}

export async function googleLoginApi(idToken: string): Promise<AuthTokenResponse> {
  const { data } = await apiClient.post<ApiResponse<AuthTokenResponse>>('/auth/google', {
    idToken,
  });
  return data.data;
}

export async function forgotPasswordApi(email: string): Promise<string> {
  const { data } = await apiClient.post<ApiResponse<null>>('/auth/forgot-password', { email });
  return data.message;
}

export async function verifyOtpApi(email: string, otp: string): Promise<{ resetToken: string }> {
  const { data } = await apiClient.post<ApiResponse<{ resetToken: string }>>('/auth/verify-otp', {
    email,
    otp,
  });
  return data.data;
}

export async function resetPasswordApi(resetToken: string, newPassword: string): Promise<string> {
  const { data } = await apiClient.post<ApiResponse<null>>('/auth/reset-password', {
    resetToken,
    newPassword,
  });
  return data.message;
}

export async function getMeApi(): Promise<UserProfile> {
  const { data } = await apiClient.get<ApiResponse<UserProfile>>('/users/me');
  return data.data;
}

export async function updateMeApi(payload: UpdateProfilePayload): Promise<UserProfile> {
  const { data } = await apiClient.put<ApiResponse<UserProfile>>('/users/me', payload);
  return data.data;
}

export async function updateDoctorProfileApi(
  payload: UpdateDoctorProfilePayload,
): Promise<UserProfile> {
  const { data } = await apiClient.put<ApiResponse<UserProfile>>('/doctor/profile', payload);
  return data.data;
}
