import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import * as specialtiesController from './specialties.controller';
import { listPublicSpecialtiesQuerySchema } from './specialties.schema';

const router = Router();

router.get(
  '/',
  validate({ query: listPublicSpecialtiesQuerySchema }),
  asyncHandler(specialtiesController.listPublic),
);

export default router;
