import { AppointmentInvoiceSummary, AppointmentStatus, ClinicTimeSlot } from './appointment';
import { Gender } from './auth';
import { MedicineUnit } from './catalog';

export interface DoctorDashboardStats {
  today: string;
  yesterday: string;
  waiting_today: number;
  completed_today: number;
  total_yesterday: number;
  total_confirmed_upcoming: number;
}

export interface PrescriptionItemDto {
  id: number;
  medicine_id: number;
  medicine_name: string;
  medicine_unit: MedicineUnit;
  quantity: number;
  dosage_instruction: string;
}

export interface MedicalRecordDto {
  id: number;
  appointment_id: number;
  appointment_date: string;
  time_slot: ClinicTimeSlot;
  symptoms: string;
  specialty_id: number;
  specialty_name: string;
  doctor_id: number | null;
  doctor_name: string | null;
  diagnosis: string;
  notes: string | null;
  follow_up_date: string | null;
  created_at: string;
  prescriptions: PrescriptionItemDto[];
}

export interface DoctorAppointmentItem {
  id: number;
  patient_id: number;
  patient_name: string;
  patient_email: string;
  patient_phone: string | null;
  patient_gender: Gender | null;
  patient_date_of_birth: string | null;
  patient_address: string | null;
  specialty_id: number;
  specialty_name: string;
  doctor_id: number;
  doctor_name: string;
  appointment_date: string;
  time_slot: ClinicTimeSlot;
  symptoms: string;
  status: AppointmentStatus;
  cancel_reason: string | null;
  has_medical_record: boolean;
  invoice: AppointmentInvoiceSummary | null;
  created_at: string;
  updated_at: string;
}

export interface DoctorAppointmentDetail {
  appointment: DoctorAppointmentItem;
  current_record: MedicalRecordDto | null;
  patient_history: MedicalRecordDto[];
}

export interface ExaminePrescriptionPayloadItem {
  medicine_id: number;
  quantity: number;
  dosage_instruction: string;
}

export interface ExamineAppointmentPayload {
  diagnosis: string;
  notes?: string | null;
  follow_up_date?: string | null;
  examination_fee: number;
  prescriptions: ExaminePrescriptionPayloadItem[];
}

export interface AppointmentMedicalRecordResult {
  appointment: {
    id: number;
    appointment_date: string;
    time_slot: ClinicTimeSlot;
    symptoms: string;
    status: AppointmentStatus;
    specialty_id: number;
    specialty_name: string;
  };
  patient: {
    id: number;
    full_name: string;
    email: string;
    phone: string | null;
    gender: Gender | null;
    date_of_birth: string | null;
    address: string | null;
  };
  doctor: {
    id: number | null;
    full_name: string | null;
    specialty_name: string;
    experience_years: number | null;
  };
  record: {
    id: number;
    diagnosis: string;
    notes: string | null;
    follow_up_date: string | null;
    created_at: string;
    prescriptions: PrescriptionItemDto[];
  };
  invoice: {
    id: number;
    invoice_code: string;
    amount: number;
    payment_status: 'UNPAID' | 'PAID';
    payment_method: 'CASH' | 'PAYOS' | null;
    paid_at: string | null;
  } | null;
}
