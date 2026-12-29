import { Router } from 'express';
import { authenticate } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import * as usersController from './users.controller';
import { updateMyProfileBodySchema } from './users.schema';

const router = Router();

router.get('/me', authenticate, asyncHandler(usersController.getMe));

router.put(
  '/me',
  authenticate,
  validate({ body: updateMyProfileBodySchema }),
  asyncHandler(usersController.updateMe),
);

export default router;
