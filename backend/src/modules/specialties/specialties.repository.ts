import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { dbPool, SqlParam } from '../../config/db';

export interface SpecialtyRow extends RowDataPacket {
  id: number;
  name: string;
  description: string | null;
  is_active: number | boolean;
  created_at: Date;
  doctor_count: number;
  appointment_count: number;
}

interface CountRow extends RowDataPacket {
  total: number;
}

const SPECIALTY_SELECT_SQL = `
  SELECT
    s.id,
    s.name,
    s.description,
    s.is_active,
    s.created_at,
    (SELECT COUNT(*) FROM doctors d WHERE d.specialty_id = s.id) AS doctor_count,
    (SELECT COUNT(*) FROM appointments a WHERE a.specialty_id = s.id) AS appointment_count
  FROM specialties s
`;

export async function findActiveSpecialties(search?: string): Promise<SpecialtyRow[]> {
  const conditions: string[] = ['s.is_active = TRUE'];
  const params: SqlParam[] = [];

  if (search) {
    conditions.push('(s.name LIKE ? OR s.description LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like);
  }

  const [rows] = await dbPool.execute<SpecialtyRow[]>(
    `${SPECIALTY_SELECT_SQL}
     WHERE ${conditions.join(' AND ')}
     ORDER BY s.id ASC`,
    params,
  );
  return rows;
}

export async function findAdminSpecialties(params: {
  search?: string;
  isActive?: boolean;
  page: number;
  limit: number;
}): Promise<{ rows: SpecialtyRow[]; total: number }> {
  const conditions: string[] = ['1 = 1'];
  const values: SqlParam[] = [];

  if (params.search) {
    conditions.push('(s.name LIKE ? OR s.description LIKE ?)');
    const like = `%${params.search}%`;
    values.push(like, like);
  }

  if (params.isActive !== undefined) {
    conditions.push('s.is_active = ?');
    values.push(params.isActive ? 1 : 0);
  }

  const whereClause = conditions.join(' AND ');

  const [countRows] = await dbPool.execute<CountRow[]>(
    `SELECT COUNT(*) AS total FROM specialties s WHERE ${whereClause}`,
    values,
  );
  const total = Number(countRows[0]?.total ?? 0);

  const offset = (params.page - 1) * params.limit;
  const [rows] = await dbPool.execute<SpecialtyRow[]>(
    `${SPECIALTY_SELECT_SQL}
     WHERE ${whereClause}
     ORDER BY s.id ASC
     LIMIT ${params.limit} OFFSET ${offset}`,
    values,
  );

  return { rows, total };
}

export async function findSpecialtyById(id: number): Promise<SpecialtyRow | null> {
  const [rows] = await dbPool.execute<SpecialtyRow[]>(
    `${SPECIALTY_SELECT_SQL} WHERE s.id = ? LIMIT 1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function findSpecialtyByName(name: string, excludeId?: number): Promise<SpecialtyRow | null> {
  const sql = excludeId
    ? `${SPECIALTY_SELECT_SQL} WHERE LOWER(s.name) = LOWER(?) AND s.id <> ? LIMIT 1`
    : `${SPECIALTY_SELECT_SQL} WHERE LOWER(s.name) = LOWER(?) LIMIT 1`;
  const params = excludeId ? [name, excludeId] : [name];
  const [rows] = await dbPool.execute<SpecialtyRow[]>(sql, params);
  return rows[0] ?? null;
}

export async function createSpecialty(data: {
  name: string;
  description: string | null;
  is_active: boolean;
}): Promise<number> {
  const [result] = await dbPool.execute<ResultSetHeader>(
    `INSERT INTO specialties (name, description, is_active) VALUES (?, ?, ?)`,
    [data.name, data.description, data.is_active ? 1 : 0],
  );
  return result.insertId;
}

export async function updateSpecialty(
  id: number,
  data: {
    name?: string;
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
  await dbPool.execute(`UPDATE specialties SET ${fields.join(', ')} WHERE id = ?`, values);
}

export async function deleteSpecialtyHard(id: number): Promise<void> {
  await dbPool.execute(`DELETE FROM specialties WHERE id = ?`, [id]);
}
