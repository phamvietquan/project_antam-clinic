import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import {
  CreateMedicineInput,
  ListAdminMedicinesQuery,
  ListDoctorMedicinesQuery,
  UpdateMedicineInput,
} from './medicines.schema';
import * as medicinesService from './medicines.service';

export async function listForDoctor(req: Request, res: Response): Promise<Response> {
  const data = await medicinesService.listDoctorMedicines(
    req.query as unknown as ListDoctorMedicinesQuery,
  );
  return sendSuccess(res, data, 'Tra cứu danh mục thuốc thành công');
}

export async function listAdmin(req: Request, res: Response): Promise<Response> {
  const data = await medicinesService.listAdminMedicines(
    req.query as unknown as ListAdminMedicinesQuery,
  );
  return sendSuccess(res, data, 'Lấy danh mục thuốc tham khảo thành công');
}

export async function createAdmin(req: Request, res: Response): Promise<Response> {
  const data = await medicinesService.createMedicine(req.body as CreateMedicineInput);
  return sendSuccess(res, data, 'Thêm thuốc vào danh mục tham khảo thành công', 201);
}

export async function updateAdmin(req: Request, res: Response): Promise<Response> {
  const id = Number(req.params.id);
  const data = await medicinesService.updateMedicine(id, req.body as UpdateMedicineInput);
  return sendSuccess(res, data, 'Cập nhật thông tin thuốc thành công');
}

export async function removeAdmin(req: Request, res: Response): Promise<Response> {
  const id = Number(req.params.id);
  const result = await medicinesService.deleteMedicine(id);
  return sendSuccess(
    res,
    { mode: result.mode, id: result.id, medicine: result.medicine },
    result.message,
  );
}
