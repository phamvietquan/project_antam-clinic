import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import * as medicinesController from '../medicines/medicines.controller';
import { listDoctorMedicinesQuerySchema } from '../medicines/medicines.schema';
import * as usersController from '../users/users.controller';
import { updateDoctorProfileBodySchema } from '../users/users.schema';

const router = Router();

router.use(authenticate, authorize('DOCTOR'));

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
