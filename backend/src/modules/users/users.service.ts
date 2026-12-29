import { AppError } from '../../utils/AppError';
import * as authRepo from '../auth/auth.repository';
import { mapUserRowToPublic, PublicUser } from '../auth/auth.service';
import * as usersRepo from './users.repository';
import { UpdateDoctorProfileInput, UpdateMyProfileInput } from './users.schema';

export async function getMyProfile(userId: number): Promise<PublicUser> {
  const row = await authRepo.findUserById(userId);
  if (!row) {
    throw new AppError(404, 'Không tìm thấy thông tin tài khoản');
  }
  return mapUserRowToPublic(row);
}

export async function updateMyProfile(
  userId: number,
  input: UpdateMyProfileInput,
): Promise<PublicUser> {
  await usersRepo.updateUserBasicProfile(userId, input);
  return getMyProfile(userId);
}

export async function updateDoctorProfile(
  userId: number,
  input: UpdateDoctorProfileInput,
): Promise<PublicUser> {
  const existing = await authRepo.findUserById(userId);
  if (!existing || existing.role !== 'DOCTOR' || existing.doctor_id === null) {
    throw new AppError(404, 'Không tìm thấy hồ sơ bác sĩ tương ứng');
  }

  await usersRepo.updateDoctorOwnProfile(userId, input);
  return getMyProfile(userId);
}
