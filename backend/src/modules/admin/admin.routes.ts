import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import appointmentsAdminRoutes from '../appointments/appointments.admin.routes';
import doctorsAdminRoutes from '../doctors/doctors.admin.routes';
import invoicesAdminRoutes from '../invoices/invoices.admin.routes';
import * as invoicesController from '../invoices/invoices.controller';
import { adminStatsQuerySchema } from '../invoices/invoices.schema';
import medicinesAdminRoutes from '../medicines/medicines.admin.routes';
import specialtiesAdminRoutes from '../specialties/specialties.admin.routes';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

router.get(
  '/stats',
  validate({ query: adminStatsQuerySchema }),
  asyncHandler(invoicesController.getAdminStats),
);

router.use('/specialties', specialtiesAdminRoutes);
router.use('/doctors', doctorsAdminRoutes);
router.use('/medicines', medicinesAdminRoutes);
router.use('/appointments', appointmentsAdminRoutes);
router.use('/invoices', invoicesAdminRoutes);

export default router;
