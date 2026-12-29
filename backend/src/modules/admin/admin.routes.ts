import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import appointmentsAdminRoutes from '../appointments/appointments.admin.routes';
import doctorsAdminRoutes from '../doctors/doctors.admin.routes';
import medicinesAdminRoutes from '../medicines/medicines.admin.routes';
import specialtiesAdminRoutes from '../specialties/specialties.admin.routes';

const router = Router();

router.use(authenticate, authorize('ADMIN'));

router.use('/specialties', specialtiesAdminRoutes);
router.use('/doctors', doctorsAdminRoutes);
router.use('/medicines', medicinesAdminRoutes);
router.use('/appointments', appointmentsAdminRoutes);

export default router;
