import { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import { sendSuccess } from '../../utils/apiResponse';
import { UpdateDoctorProfileInput, UpdateMyProfileInput } from './users.schema';
import * as usersService from './users.service';

export async function getMe(req: Request, res: Response): Promise<Response> {
  if (!req.user) {
    throw new AppError(401, 'Vui lòng đăng nhập để tiếp tục');
  }
  const user = await usersService.getMyProfile(req.user.userId);
  return sendSuccess(res, user, 'Lấy thông tin hồ sơ cá nhân thành công');
}

export async function updateMe(req: Request, res: Response): Promise<Response> {
  if (!req.user) {
    throw new AppError(401, 'Vui lòng đăng nhập để tiếp tục');
  }
  const user = await usersService.updateMyProfile(
    req.user.userId,
    req.body as UpdateMyProfileInput,
  );
  return sendSuccess(res, user, 'Cập nhật hồ sơ cá nhân thành công');
}

export async function updateDoctorProfile(req: Request, res: Response): Promise<Response> {
  if (!req.user) {
    throw new AppError(401, 'Vui lòng đăng nhập để tiếp tục');
  }
  const user = await usersService.updateDoctorProfile(
    req.user.userId,
    req.body as UpdateDoctorProfileInput,
  );
  return sendSuccess(res, user, 'Cập nhật hồ sơ bác sĩ thành công');
}
