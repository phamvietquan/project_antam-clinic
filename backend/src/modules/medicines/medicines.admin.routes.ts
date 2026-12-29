import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { idParamSchema } from '../specialties/specialties.schema';
import * as medicinesController from './medicines.controller';
import {
  createMedicineBodySchema,
  listAdminMedicinesQuerySchema,
  updateMedicineBodySchema,
} from './medicines.schema';

const router = Router();

router.get(
  '/',
  validate({ query: listAdminMedicinesQuerySchema }),
  asyncHandler(medicinesController.listAdmin),
);

router.post(
  '/',
  validate({ body: createMedicineBodySchema }),
  asyncHandler(medicinesController.createAdmin),
);

router.put(
  '/:id',
  validate({ params: idParamSchema, body: updateMedicineBodySchema }),
  asyncHandler(medicinesController.updateAdmin),
);

router.delete(
  '/:id',
  validate({ params: idParamSchema }),
  asyncHandler(medicinesController.removeAdmin),
);

export default router;
