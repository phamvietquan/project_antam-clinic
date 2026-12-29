import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import * as doctorsController from './doctors.controller';
import { listPublicDoctorsQuerySchema } from './doctors.schema';

const router = Router();

router.get(
  '/',
  validate({ query: listPublicDoctorsQuerySchema }),
  asyncHandler(doctorsController.listPublic),
);

export default router;
