import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import * as specialtiesController from './specialties.controller';
import {
  createSpecialtyBodySchema,
  idParamSchema,
  listAdminSpecialtiesQuerySchema,
  updateSpecialtyBodySchema,
} from './specialties.schema';

const router = Router();

router.get(
  '/',
  validate({ query: listAdminSpecialtiesQuerySchema }),
  asyncHandler(specialtiesController.listAdmin),
);

router.post(
  '/',
  validate({ body: createSpecialtyBodySchema }),
  asyncHandler(specialtiesController.create),
);

router.put(
  '/:id',
  validate({ params: idParamSchema, body: updateSpecialtyBodySchema }),
  asyncHandler(specialtiesController.update),
);

router.delete(
  '/:id',
  validate({ params: idParamSchema }),
  asyncHandler(specialtiesController.remove),
);

export default router;
