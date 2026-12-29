import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { idParamSchema } from '../specialties/specialties.schema';
import * as appointmentsController from './appointments.controller';
import {
  cancelAppointmentBodySchema,
  createAppointmentBodySchema,
  listMyAppointmentsQuerySchema,
} from './appointments.schema';

const router = Router();

router.post(
  '/',
  authenticate,
  authorize('PATIENT'),
  validate({ body: createAppointmentBodySchema }),
  asyncHandler(appointmentsController.createMyAppointment),
);

router.get(
  '/my',
  authenticate,
  authorize('PATIENT'),
  validate({ query: listMyAppointmentsQuerySchema }),
  asyncHandler(appointmentsController.listMyAppointments),
);

router.patch(
  '/:id/cancel',
  authenticate,
  authorize('PATIENT', 'ADMIN'),
  validate({ params: idParamSchema, body: cancelAppointmentBodySchema }),
  asyncHandler(appointmentsController.cancelAppointment),
);

export default router;
