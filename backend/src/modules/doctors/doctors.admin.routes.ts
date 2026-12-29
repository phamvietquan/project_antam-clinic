import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { idParamSchema } from '../specialties/specialties.schema';
import * as doctorsController from './doctors.controller';
import {
  createAdminDoctorBodySchema,
  listAdminDoctorsQuerySchema,
  patchAdminDoctorBodySchema,
  updateAdminDoctorBodySchema,
} from './doctors.schema';

const router = Router();

router.get(
  '/',
  validate({ query: listAdminDoctorsQuerySchema }),
  asyncHandler(doctorsController.listAdmin),
);

router.post(
  '/',
  validate({ body: createAdminDoctorBodySchema }),
  asyncHandler(doctorsController.createAdmin),
);

router.put(
  '/:id',
  validate({ params: idParamSchema, body: updateAdminDoctorBodySchema }),
  asyncHandler(doctorsController.updateAdmin),
);

router.patch(
  '/:id',
  validate({ params: idParamSchema, body: patchAdminDoctorBodySchema }),
  asyncHandler(doctorsController.patchAdmin),
);

export default router;
