export const CLINIC_TIME_SLOTS = [
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '14:00',
  '15:00',
  '16:00',
] as const;

export type ClinicTimeSlot = (typeof CLINIC_TIME_SLOTS)[number];

export type AppointmentStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';

export type SlotUnavailableReason = 'BOOKED' | 'PAST' | 'DOCTOR_UNAVAILABLE' | null;

export interface SlotStatusItem {
  time_slot: ClinicTimeSlot;
  is_available: boolean;
  reason: SlotUnavailableReason;
}

export interface DoctorAvailableSlotsResult {
  doctor_id: number;
  doctor_name: string;
  specialty_id: number;
  specialty_name: string;
  date: string;
  is_doctor_available: boolean;
  is_past_date: boolean;
  available_slots: ClinicTimeSlot[];
  slots: SlotStatusItem[];
}

export interface AppointmentInvoiceSummary {
  id: number;
  invoice_code: string;
  amount: number;
  payment_status: 'UNPAID' | 'PAID';
}

export interface AppointmentItem {
  id: number;
  patient_id: number;
  patient_name: string;
  patient_email: string;
  patient_phone: string | null;
  specialty_id: number;
  specialty_name: string;
  doctor_id: number | null;
  doctor_name: string | null;
  doctor_experience_years: number | null;
  appointment_date: string;
  time_slot: ClinicTimeSlot;
  symptoms: string;
  status: AppointmentStatus;
  cancel_reason: string | null;
  can_cancel: boolean;
  has_medical_record: boolean;
  invoice: AppointmentInvoiceSummary | null;
  created_at: string;
  updated_at: string;
}

export interface CreateAppointmentPayload {
  specialty_id: number;
  doctor_id?: number | null;
  appointment_date: string;
  time_slot: ClinicTimeSlot;
  symptoms: string;
}

export interface AvailableDoctorOption {
  id: number;
  full_name: string;
  specialty_id: number;
  specialty_name: string;
  experience_years: number;
  bio: string | null;
}

export interface AppointmentAvailableDoctorsResult {
  appointment_id: number;
  specialty_id: number;
  specialty_name: string;
  appointment_date: string;
  time_slot: ClinicTimeSlot;
  doctors: AvailableDoctorOption[];
}
