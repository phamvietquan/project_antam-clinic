import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import {
  CreateAdminDoctorInput,
  ListAdminDoctorsQuery,
  ListPublicDoctorsQuery,
  PatchAdminDoctorInput,
  UpdateAdminDoctorInput,
} from './doctors.schema';
import * as doctorsService from './doctors.service';

export async function listPublic(req: Request, res: Response): Promise<Response> {
  const data = await doctorsService.listPublicDoctors(
    req.query as unknown as ListPublicDoctorsQuery,
  );
  return sendSuccess(res, data, 'Lấy danh sách bác sĩ thành công');
}

export async function listAdmin(req: Request, res: Response): Promise<Response> {
  const data = await doctorsService.listAdminDoctors(
    req.query as unknown as ListAdminDoctorsQuery,
  );
  return sendSuccess(res, data, 'Lấy danh sách bác sĩ thành công');
}

export async function createAdmin(req: Request, res: Response): Promise<Response> {
  const data = await doctorsService.createAdminDoctor(req.body as CreateAdminDoctorInput);
  return sendSuccess(res, data, 'Tạo tài khoản và hồ sơ bác sĩ thành công', 201);
}

export async function updateAdmin(req: Request, res: Response): Promise<Response> {
  const id = Number(req.params.id);
  const data = await doctorsService.updateAdminDoctor(id, req.body as UpdateAdminDoctorInput);
  return sendSuccess(res, data, 'Cập nhật thông tin bác sĩ thành công');
}

export async function patchAdmin(req: Request, res: Response): Promise<Response> {
  const id = Number(req.params.id);
  const data = await doctorsService.updateAdminDoctor(id, req.body as PatchAdminDoctorInput);
  return sendSuccess(res, data, 'Cập nhật trạng thái bác sĩ thành công');
}
