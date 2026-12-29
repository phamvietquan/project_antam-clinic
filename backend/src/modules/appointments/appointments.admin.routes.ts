import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { idParamSchema } from '../specialties/specialties.schema';
import * as appointmentsController from './appointments.controller';
import {
  assignDoctorBodySchema,
  listAdminAppointmentsQuerySchema,
} from './appointments.schema';

const router = Router();

router.get(
  '/',
  validate({ query: listAdminAppointmentsQuerySchema }),
  asyncHandler(appointmentsController.listAdminAppointments),
);

router.get(
  '/:id/available-doctors',
  validate({ params: idParamSchema }),
  asyncHandler(appointmentsController.getAvailableDoctorsForAppointment),
);

router.patch(
  '/:id/assign-doctor',
  validate({ params: idParamSchema, body: assignDoctorBodySchema }),
  asyncHandler(appointmentsController.assignDoctor),
);

export default router;
