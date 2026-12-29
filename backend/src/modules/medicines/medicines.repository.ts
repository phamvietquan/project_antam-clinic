import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { dbPool, SqlParam } from '../../config/db';
import { MedicineUnit } from './medicines.schema';

export interface MedicineRow extends RowDataPacket {
  id: number;
  name: string;
  unit: MedicineUnit;
  default_dosage: string | null;
  description: string | null;
  is_active: number | boolean;
  created_at: Date;
  usage_count: number;
}

interface CountRow extends RowDataPacket {
  total: number;
}

const MEDICINE_SELECT_SQL = `
  SELECT
    m.id,
    m.name,
    m.unit,
    m.default_dosage,
    m.description,
    m.is_active,
    m.created_at,
    (SELECT COUNT(*) FROM prescription_items pi WHERE pi.medicine_id = m.id) AS usage_count
  FROM medicines m
`;

export async function findActiveMedicines(search?: string): Promise<MedicineRow[]> {
  const conditions: string[] = ['m.is_active = TRUE'];
  const values: SqlParam[] = [];

  if (search) {
    conditions.push('(m.name LIKE ? OR m.default_dosage LIKE ? OR m.description LIKE ?)');
    const like = `%${search}%`;
    values.push(like, like, like);
  }

  const [rows] = await dbPool.execute<MedicineRow[]>(
    `${MEDICINE_SELECT_SQL}
     WHERE ${conditions.join(' AND ')}
     ORDER BY m.name ASC
     LIMIT 50`,
    values,
  );
  return rows;
}

export async function findAdminMedicines(params: {
  search?: string;
  unit?: MedicineUnit;
  isActive?: boolean;
  page: number;
  limit: number;
}): Promise<{ rows: MedicineRow[]; total: number }> {
  const conditions: string[] = ['1 = 1'];
  const values: SqlParam[] = [];

  if (params.search) {
    conditions.push('(m.name LIKE ? OR m.default_dosage LIKE ? OR m.description LIKE ?)');
    const like = `%${params.search}%`;
    values.push(like, like, like);
  }

  if (params.unit) {
    conditions.push('m.unit = ?');
    values.push(params.unit);
  }

  if (params.isActive !== undefined) {
    conditions.push('m.is_active = ?');
    values.push(params.isActive ? 1 : 0);
  }

  const whereClause = conditions.join(' AND ');

  const [countRows] = await dbPool.execute<CountRow[]>(
    `SELECT COUNT(*) AS total FROM medicines m WHERE ${whereClause}`,
    values,
  );
  const total = Number(countRows[0]?.total ?? 0);

  const offset = (params.page - 1) * params.limit;
  const [rows] = await dbPool.execute<MedicineRow[]>(
    `${MEDICINE_SELECT_SQL}
     WHERE ${whereClause}
     ORDER BY m.id DESC
     LIMIT ${params.limit} OFFSET ${offset}`,
    values,
  );

  return { rows, total };
}

export async function findMedicineById(id: number): Promise<MedicineRow | null> {
  const [rows] = await dbPool.execute<MedicineRow[]>(
    `${MEDICINE_SELECT_SQL} WHERE m.id = ? LIMIT 1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function findMedicineByName(
  name: string,
  excludeId?: number,
): Promise<MedicineRow | null> {
  const sql = excludeId
    ? `${MEDICINE_SELECT_SQL} WHERE LOWER(m.name) = LOWER(?) AND m.id <> ? LIMIT 1`
    : `${MEDICINE_SELECT_SQL} WHERE LOWER(m.name) = LOWER(?) LIMIT 1`;
  const params = excludeId ? [name, excludeId] : [name];
  const [rows] = await dbPool.execute<MedicineRow[]>(sql, params);
  return rows[0] ?? null;
}

export async function createMedicine(data: {
  name: string;
  unit: MedicineUnit;
  default_dosage: string | null;
  description: string | null;
  is_active: boolean;
}): Promise<number> {
  const [result] = await dbPool.execute<ResultSetHeader>(
    `INSERT INTO medicines (name, unit, default_dosage, description, is_active)
     VALUES (?, ?, ?, ?, ?)`,
    [data.name, data.unit, data.default_dosage, data.description, data.is_active ? 1 : 0],
  );
  return result.insertId;
}

export async function updateMedicine(
  id: number,
  data: {
    name?: string;
    unit?: MedicineUnit;
    default_dosage?: string | null;
    description?: string | null;
    is_active?: boolean;
  },
): Promise<void> {
  const fields: string[] = [];
  const values: SqlParam[] = [];

  if (data.name !== undefined) {
    fields.push('name = ?');
    values.push(data.name);
  }
  if (data.unit !== undefined) {
    fields.push('unit = ?');
    values.push(data.unit);
  }
  if (data.default_dosage !== undefined) {
    fields.push('default_dosage = ?');
    values.push(data.default_dosage);
  }
  if (data.description !== undefined) {
    fields.push('description = ?');
    values.push(data.description);
  }
  if (data.is_active !== undefined) {
    fields.push('is_active = ?');
    values.push(data.is_active ? 1 : 0);
  }

  if (fields.length === 0) return;

  values.push(id);
  await dbPool.execute(`UPDATE medicines SET ${fields.join(', ')} WHERE id = ?`, values);
}

export async function deleteMedicineHard(id: number): Promise<void> {
  await dbPool.execute(`DELETE FROM medicines WHERE id = ?`, [id]);
}
