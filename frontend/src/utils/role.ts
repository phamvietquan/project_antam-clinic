import { UserRole } from '../types/auth';

export function getRoleHomePath(role: UserRole): string {
  switch (role) {
    case 'ADMIN':
      return '/admin';
    case 'DOCTOR':
      return '/doctor';
    case 'PATIENT':
    default:
      return '/patient';
  }
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'ADMIN':
      return 'Quản trị viên';
    case 'DOCTOR':
      return 'Bác sĩ';
    case 'PATIENT':
    default:
      return 'Bệnh nhân';
  }
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
