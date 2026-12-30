import { Router } from 'express';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { idParamSchema } from '../specialties/specialties.schema';
import * as invoicesController from './invoices.controller';
import { listAdminInvoicesQuerySchema } from './invoices.schema';

const router = Router();

router.get(
  '/',
  validate({ query: listAdminInvoicesQuerySchema }),
  asyncHandler(invoicesController.listAdminInvoices),
);

router.post(
  '/:id/pay-cash',
  validate({ params: idParamSchema }),
  asyncHandler(invoicesController.payCash),
);

export default router;
