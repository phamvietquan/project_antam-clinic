import { Router } from 'express';
import adminRoutes from '../modules/admin/admin.routes';
import appointmentsRoutes from '../modules/appointments/appointments.routes';
import authRoutes from '../modules/auth/auth.routes';
import doctorRoutes from '../modules/doctor/doctor.routes';
import doctorsRoutes from '../modules/doctors/doctors.routes';
import healthRoutes from '../modules/health/health.routes';
import invoicesRoutes from '../modules/invoices/invoices.routes';
import paymentsRoutes from '../modules/invoices/payments.routes';
import specialtiesRoutes from '../modules/specialties/specialties.routes';
import usersRoutes from '../modules/users/users.routes';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/specialties', specialtiesRoutes);
router.use('/doctors', doctorsRoutes);
router.use('/appointments', appointmentsRoutes);
router.use('/invoices', invoicesRoutes);
router.use('/payments', paymentsRoutes);
router.use('/doctor', doctorRoutes);
router.use('/admin', adminRoutes);

export default router;
