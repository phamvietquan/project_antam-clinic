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

export const APPOINTMENT_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const ACTIVE_SLOT_STATUSES: readonly AppointmentStatus[] = ['CONFIRMED', 'COMPLETED'];
export const CANCELLABLE_STATUSES: readonly AppointmentStatus[] = ['PENDING', 'CONFIRMED'];

export const MIN_CANCEL_NOTICE_HOURS = 2;
export const MIN_CANCEL_NOTICE_MS = MIN_CANCEL_NOTICE_HOURS * 60 * 60 * 1000;

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export function isValidCalendarDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function getVietnamNowParts(now: Date = new Date()): {
  dateStr: string;
  timeStr: string;
  timestampMs: number;
} {
  const vnShifted = new Date(now.getTime() + VN_OFFSET_MS);
  const year = vnShifted.getUTCFullYear();
  const month = String(vnShifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(vnShifted.getUTCDate()).padStart(2, '0');
  const hour = String(vnShifted.getUTCHours()).padStart(2, '0');
  const minute = String(vnShifted.getUTCMinutes()).padStart(2, '0');

  return {
    dateStr: `${year}-${month}-${day}`,
    timeStr: `${hour}:${minute}`,
    timestampMs: now.getTime(),
  };
}

export function getVietnamSlotEpochMs(appointmentDate: string, timeSlot: string): number {
  const [year, month, day] = appointmentDate.split('-').map(Number);
  const [hour, minute] = timeSlot.split(':').map(Number);
  return Date.UTC(year, month - 1, day, hour, minute, 0, 0) - VN_OFFSET_MS;
}

export function isDateInPast(appointmentDate: string, now: Date = new Date()): boolean {
  const { dateStr } = getVietnamNowParts(now);
  return appointmentDate < dateStr;
}

export function isSlotInPast(
  appointmentDate: string,
  timeSlot: string,
  now: Date = new Date(),
): boolean {
  return getVietnamSlotEpochMs(appointmentDate, timeSlot) <= now.getTime();
}

export function hasMinimumCancelNotice(
  appointmentDate: string,
  timeSlot: string,
  now: Date = new Date(),
): boolean {
  const diffMs = getVietnamSlotEpochMs(appointmentDate, timeSlot) - now.getTime();
  return diffMs >= MIN_CANCEL_NOTICE_MS;
}
