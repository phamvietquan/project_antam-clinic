import { Request, Response } from 'express';
import { AppError } from '../../utils/AppError';
import { sendSuccess } from '../../utils/apiResponse';
import {
  ExamineAppointmentInput,
  ListDoctorAppointmentsQuery,
} from './examinations.schema';
import * as examsService from './examinations.service';

function requireDoctorId(req: Request): number {
  const doctorId = req.user?.doctorId;
  if (!doctorId) {
    throw new AppError(403, 'Không tìm thấy hồ sơ bác sĩ gắn với tài khoản này');
  }
  return doctorId;
}

export async function getDashboard(req: Request, res: Response): Promise<Response> {
  const doctorId = requireDoctorId(req);
  const data = await examsService.getDoctorDashboard(doctorId);
  return sendSuccess(res, data, 'Lấy thống kê bác sĩ thành công');
}

export async function listAppointments(req: Request, res: Response): Promise<Response> {
  const doctorId = requireDoctorId(req);
  const data = await examsService.listDoctorAppointments(
    doctorId,
    req.query as unknown as ListDoctorAppointmentsQuery,
  );
  return sendSuccess(res, data, 'Lấy hàng đợi khám của bác sĩ thành công');
}

export async function getAppointmentDetail(req: Request, res: Response): Promise<Response> {
  const doctorId = requireDoctorId(req);
  const appointmentId = Number(req.params.id);
  const data = await examsService.getDoctorAppointmentDetail(doctorId, appointmentId);
  return sendSuccess(res, data, 'Lấy chi tiết ca khám và tiền sử bệnh án thành công');
}

export async function examine(req: Request, res: Response): Promise<Response> {
  const doctorId = requireDoctorId(req);
  const appointmentId = Number(req.params.id);
  const data = await examsService.examineAppointment(
    doctorId,
    appointmentId,
    req.body as ExamineAppointmentInput,
  );
  return sendSuccess(
    res,
    data,
    'Hoàn tất khám bệnh, xuất đơn thuốc điện tử và tự động sinh hóa đơn tiền khám thành công',
    201,
  );
}

export async function getAppointmentRecord(req: Request, res: Response): Promise<Response> {
  const appointmentId = Number(req.params.id);
  const data = await examsService.getAppointmentMedicalRecord(appointmentId, {
    userId: req.user!.userId,
    role: req.user!.role,
    doctorId: req.user!.doctorId ?? null,
  });
  return sendSuccess(res, data, 'Lấy bệnh án và đơn thuốc điện tử thành công');
}
