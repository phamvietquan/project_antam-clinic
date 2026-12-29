import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import {
  CreateSpecialtyInput,
  ListAdminSpecialtiesQuery,
  ListPublicSpecialtiesQuery,
  UpdateSpecialtyInput,
} from './specialties.schema';
import * as specialtiesService from './specialties.service';

export async function listPublic(req: Request, res: Response): Promise<Response> {
  const data = await specialtiesService.listPublicSpecialties(
    req.query as unknown as ListPublicSpecialtiesQuery,
  );
  return sendSuccess(res, data, 'Lấy danh sách chuyên khoa thành công');
}

export async function listAdmin(req: Request, res: Response): Promise<Response> {
  const data = await specialtiesService.listAdminSpecialties(
    req.query as unknown as ListAdminSpecialtiesQuery,
  );
  return sendSuccess(res, data, 'Lấy danh sách chuyên khoa thành công');
}

export async function create(req: Request, res: Response): Promise<Response> {
  const data = await specialtiesService.createSpecialty(req.body as CreateSpecialtyInput);
  return sendSuccess(res, data, 'Tạo chuyên khoa mới thành công', 201);
}

export async function update(req: Request, res: Response): Promise<Response> {
  const id = Number(req.params.id);
  const data = await specialtiesService.updateSpecialty(id, req.body as UpdateSpecialtyInput);
  return sendSuccess(res, data, 'Cập nhật chuyên khoa thành công');
}

export async function remove(req: Request, res: Response): Promise<Response> {
  const id = Number(req.params.id);
  const result = await specialtiesService.deleteSpecialty(id);
  return sendSuccess(
    res,
    { mode: result.mode, id: result.id, specialty: result.specialty },
    result.message,
  );
}
