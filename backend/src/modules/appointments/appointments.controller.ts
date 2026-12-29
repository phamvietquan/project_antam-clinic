import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import {
  AssignDoctorInput,
  AvailableSlotsQuery,
  CancelAppointmentInput,
  CreateAppointmentInput,
  ListAdminAppointmentsQuery,
  ListMyAppointmentsQuery,
} from './appointments.schema';
import * as appointmentsService from './appointments.service';

export async function getAvailableSlots(req: Request, res: Response): Promise<Response> {
  const doctorId = Number(req.params.id);
  const query = req.query as unknown as AvailableSlotsQuery;
  const data = await appointmentsService.getDoctorAvailableSlots(doctorId, query.date);
  return sendSuccess(res, data, 'Lấy danh sách khung giờ trống thành công');
}

export async function createMyAppointment(req: Request, res: Response): Promise<Response> {
  const patientId = req.user!.userId;
  const data = await appointmentsService.createPatientAppointment(
    patientId,
    req.body as CreateAppointmentInput,
  );
  const message =
    data.status === 'CONFIRMED'
      ? 'Đặt lịch khám thành công và đã được xác nhận'
      : 'Đặt lịch khám thành công, đang chờ phòng khám sắp xếp bác sĩ phù hợp';
  return sendSuccess(res, data, message, 201);
}

export async function listMyAppointments(req: Request, res: Response): Promise<Response> {
  const patientId = req.user!.userId;
  const data = await appointmentsService.listMyAppointments(
    patientId,
    req.query as unknown as ListMyAppointmentsQuery,
  );
  return sendSuccess(res, data, 'Lấy danh sách lịch hẹn của bạn thành công');
}

export async function cancelAppointment(req: Request, res: Response): Promise<Response> {
  const appointmentId = Number(req.params.id);
  const data = await appointmentsService.cancelAppointment(
    appointmentId,
    { userId: req.user!.userId, role: req.user!.role },
    req.body as CancelAppointmentInput,
  );
  return sendSuccess(res, data, 'Hủy lịch hẹn thành công');
}

export async function listAdminAppointments(req: Request, res: Response): Promise<Response> {
  const data = await appointmentsService.listAdminAppointments(
    req.query as unknown as ListAdminAppointmentsQuery,
  );
  return sendSuccess(res, data, 'Lấy danh sách lịch hẹn thành công');
}

export async function getAvailableDoctorsForAppointment(
  req: Request,
  res: Response,
): Promise<Response> {
  const appointmentId = Number(req.params.id);
  const data = await appointmentsService.getAvailableDoctorsForAppointment(appointmentId);
  return sendSuccess(res, data, 'Lấy danh sách bác sĩ trống lịch phù hợp thành công');
}

export async function assignDoctor(req: Request, res: Response): Promise<Response> {
  const appointmentId = Number(req.params.id);
  const data = await appointmentsService.assignDoctorToAppointment(
    appointmentId,
    req.body as AssignDoctorInput,
  );
  return sendSuccess(res, data, 'Điều phối gán bác sĩ thành công');
}
