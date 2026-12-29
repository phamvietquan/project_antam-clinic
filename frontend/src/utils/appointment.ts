import { AppointmentStatus, ClinicTimeSlot } from '../types/appointment';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export function getVietnamTodayDateString(offsetDays = 0): string {
  const shifted = new Date(Date.now() + VN_OFFSET_MS + offsetDays * 24 * 60 * 60 * 1000);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isSlotPastInVietnam(appointmentDate: string, timeSlot: ClinicTimeSlot): boolean {
  const [year, month, day] = appointmentDate.split('-').map(Number);
  const [hour, minute] = timeSlot.split(':').map(Number);
  if (!year || !month || !day || Number.isNaN(hour) || Number.isNaN(minute)) return false;
  const slotEpochMs = Date.UTC(year, month - 1, day, hour, minute, 0, 0) - VN_OFFSET_MS;
  return slotEpochMs <= Date.now();
}

export function formatDateVi(dateStr: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return dateStr;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatDateTimeVi(isoStr: string): string {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return isoStr;
  return d.toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getAppointmentStatusMeta(status: AppointmentStatus): {
  label: string;
  variant: 'confirmed' | 'pending' | 'completed' | 'danger' | 'primary';
} {
  switch (status) {
    case 'CONFIRMED':
      return { label: 'Đã xác nhận', variant: 'confirmed' };
    case 'PENDING':
      return { label: 'Chờ điều phối', variant: 'pending' };
    case 'COMPLETED':
      return { label: 'Đã hoàn thành', variant: 'completed' };
    case 'CANCELLED':
      return { label: 'Đã hủy', variant: 'danger' };
    case 'NO_SHOW':
      return { label: 'Vắng mặt', variant: 'danger' };
  }
}
