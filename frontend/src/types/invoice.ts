import { ClinicTimeSlot } from './appointment';

export type PaymentStatus = 'UNPAID' | 'PAID';
export type PaymentMethod = 'CASH' | 'PAYOS';

export interface InvoiceItem {
  id: number;
  invoice_code: string;
  appointment_id: number;
  patient_id: number;
  patient_name: string;
  patient_email: string;
  patient_phone: string | null;
  specialty_id: number;
  specialty_name: string;
  doctor_id: number | null;
  doctor_name: string | null;
  appointment_date: string;
  time_slot: ClinicTimeSlot;
  amount: number;
  payment_method: PaymentMethod | null;
  payment_status: PaymentStatus;
  payos_order_code: number | null;
  payos_checkout_url: string | null;
  payos_qr_code: string | null;
  paid_at: string | null;
  confirmed_by: number | null;
  confirmed_by_name: string | null;
  created_at: string;
}

export interface PayosLinkResult {
  invoice: InvoiceItem;
  order_code: number;
  checkout_url: string;
  qr_code: string;
  reused: boolean;
}

export interface AdminStatsResult {
  range: { from: string; to: string; today: string };
  revenue: {
    total_revenue: number;
    payos_revenue: number;
    cash_revenue: number;
    paid_invoices_count: number;
  };
  unpaid: {
    unpaid_invoices_count: number;
    unpaid_total_amount: number;
  };
  operations: {
    pending_appointments_count: number;
    completed_today_count: number;
    confirmed_today_count: number;
    total_completed_in_range: number;
  };
  daily_revenue: Array<{
    date: string;
    revenue: number;
    payos_revenue: number;
    cash_revenue: number;
    paid_count: number;
  }>;
  specialty_breakdown: Array<{
    specialty_id: number;
    specialty_name: string;
    completed_count: number;
    total_appointments: number;
    paid_revenue: number;
  }>;
}
