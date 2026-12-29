import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import * as examsController from '../examinations/examinations.controller';
import {
  examineAppointmentBodySchema,
  listDoctorAppointmentsQuerySchema,
} from '../examinations/examinations.schema';
import * as medicinesController from '../medicines/medicines.controller';
import { listDoctorMedicinesQuerySchema } from '../medicines/medicines.schema';
import { idParamSchema } from '../specialties/specialties.schema';
import * as usersController from '../users/users.controller';
import { updateDoctorProfileBodySchema } from '../users/users.schema';

const router = Router();

router.use(authenticate, authorize('DOCTOR'));

router.get('/dashboard', asyncHandler(examsController.getDashboard));

router.get(
  '/appointments',
  validate({ query: listDoctorAppointmentsQuerySchema }),
  asyncHandler(examsController.listAppointments),
);

router.get(
  '/appointments/:id',
  validate({ params: idParamSchema }),
  asyncHandler(examsController.getAppointmentDetail),
);

router.post(
  '/appointments/:id/examine',
  validate({ params: idParamSchema, body: examineAppointmentBodySchema }),
  asyncHandler(examsController.examine),
);

router.put(
  '/profile',
  validate({ body: updateDoctorProfileBodySchema }),
  asyncHandler(usersController.updateDoctorProfile),
);

router.get(
  '/medicines',
  validate({ query: listDoctorMedicinesQuerySchema }),
  asyncHandler(medicinesController.listForDoctor),
);

export default router;
