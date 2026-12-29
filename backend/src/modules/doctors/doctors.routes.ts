import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import * as appointmentsController from '../appointments/appointments.controller';
import { availableSlotsQuerySchema } from '../appointments/appointments.schema';
import { idParamSchema } from '../specialties/specialties.schema';
import * as doctorsController from './doctors.controller';
import { listPublicDoctorsQuerySchema } from './doctors.schema';

const router = Router();

router.get(
  '/',
  validate({ query: listPublicDoctorsQuerySchema }),
  asyncHandler(doctorsController.listPublic),
);

router.get(
  '/:id/available-slots',
  validate({ params: idParamSchema, query: availableSlotsQuerySchema }),
  asyncHandler(appointmentsController.getAvailableSlots),
);

export default router;
