import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import doctorsAdminRoutes from '../doctors/doctors.admin.routes';
import medicinesAdminRoutes from '../medicines/medicines.admin.routes';
import specialtiesAdminRoutes from '../specialties/specialties.admin.routes';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

router.use('/specialties', specialtiesAdminRoutes);
router.use('/doctors', doctorsAdminRoutes);
router.use('/medicines', medicinesAdminRoutes);

export default router;
