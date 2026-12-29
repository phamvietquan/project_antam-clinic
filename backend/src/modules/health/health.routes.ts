import { Router } from 'express';
import { RowDataPacket } from 'mysql2';
import { dbPool, testDatabaseConnection } from '../../config/db';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';

const router = Router();

interface SummaryRow extends RowDataPacket {
  specialties_count: number;
  doctors_count: number;
  medicines_count: number;
}

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    let dbConnected = false;
    let counts = {
      specialties: 0,
      doctors: 0,
      medicines: 0,
    };

    try {
      dbConnected = await testDatabaseConnection();
      if (dbConnected) {
        const [rows] = await dbPool.query<SummaryRow[]>(`
          SELECT
            (SELECT COUNT(*) FROM specialties WHERE is_active = TRUE) AS specialties_count,
            (SELECT COUNT(*) FROM doctors WHERE is_available = TRUE) AS doctors_count,
            (SELECT COUNT(*) FROM medicines WHERE is_active = TRUE) AS medicines_count
        `);
        if (rows[0]) {
          counts = {
            specialties: Number(rows[0].specialties_count),
            doctors: Number(rows[0].doctors_count),
            medicines: Number(rows[0].medicines_count),
          };
        }
      }
    } catch {
      dbConnected = false;
    }

    return sendSuccess(
      res,
      {
        status: dbConnected ? 'ok' : 'degraded',
        service: 'antam-clinic-backend',
        database: dbConnected ? 'connected' : 'disconnected',
        counts,
        timestamp: new Date().toISOString(),
      },
      'Hệ thống đang hoạt động',
    );
  }),
);

export default router;
