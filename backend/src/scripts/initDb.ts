import fs from 'node:fs/promises';
import path from 'node:path';
import mysql, { RowDataPacket } from 'mysql2/promise';
import { env } from '../config/env';

interface CountRow extends RowDataPacket {
  label: string;
  total: number;
}

async function initDatabase(): Promise<void> {
  const sqlDir = path.resolve(__dirname, '../../sql');
  const schemaSql = await fs.readFile(path.join(sqlDir, 'schema.sql'), 'utf8');
  const seedSql = await fs.readFile(path.join(sqlDir, 'seed.sql'), 'utf8');

  const connection = await mysql.createConnection({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    multipleStatements: true,
    charset: 'utf8mb4',
    allowPublicKeyRetrieval: env.DB_HOST === '127.0.0.1' || env.DB_HOST === 'localhost',
  });

  try {
    console.log(`[DB Init] Running schema.sql on ${env.DB_HOST}:${env.DB_PORT}...`);
    await connection.query(schemaSql);
    console.log('[DB Init] schema.sql imported successfully.');

    console.log('[DB Init] Running seed.sql...');
    await connection.query(seedSql);
    console.log('[DB Init] seed.sql imported successfully.');

    const [rows] = await connection.query<CountRow[]>(`
      SELECT 'users (ADMIN)' AS label, COUNT(*) AS total FROM antam_clinic.users WHERE role = 'ADMIN'
      UNION ALL
      SELECT 'users (DOCTOR)', COUNT(*) FROM antam_clinic.users WHERE role = 'DOCTOR'
      UNION ALL
      SELECT 'users (PATIENT)', COUNT(*) FROM antam_clinic.users WHERE role = 'PATIENT'
      UNION ALL
      SELECT 'specialties', COUNT(*) FROM antam_clinic.specialties
      UNION ALL
      SELECT 'doctors', COUNT(*) FROM antam_clinic.doctors
      UNION ALL
      SELECT 'medicines', COUNT(*) FROM antam_clinic.medicines
      UNION ALL
      SELECT 'appointments', COUNT(*) FROM antam_clinic.appointments
      UNION ALL
      SELECT 'medical_records', COUNT(*) FROM antam_clinic.medical_records
      UNION ALL
      SELECT 'prescription_items', COUNT(*) FROM antam_clinic.prescription_items
      UNION ALL
      SELECT 'invoices', COUNT(*) FROM antam_clinic.invoices;
    `);

    console.log('\n[DB Init] Verification summary:');
    console.table(rows);
  } finally {
    await connection.end();
  }
}

initDatabase().catch((error: unknown) => {
  console.error('[DB Init] Failed:', error instanceof Error ? error.message : error);
  process.exit(1);
});
