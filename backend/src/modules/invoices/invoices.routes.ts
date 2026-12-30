import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import { idParamSchema } from '../specialties/specialties.schema';
import * as invoicesController from './invoices.controller';
import { listMyInvoicesQuerySchema } from './invoices.schema';

const router = Router();

router.get(
  '/my',
  authenticate,
  authorize('PATIENT'),
  validate({ query: listMyInvoicesQuerySchema }),
  asyncHandler(invoicesController.listMyInvoices),
);

router.get(
  '/:id',
  authenticate,
  authorize('PATIENT', 'ADMIN'),
  validate({ params: idParamSchema }),
  asyncHandler(invoicesController.getInvoiceDetail),
);

router.post(
  '/:id/payos-link',
  authenticate,
  authorize('PATIENT', 'ADMIN'),
  validate({ params: idParamSchema }),
  asyncHandler(invoicesController.createPayosLink),
);

export default router;
