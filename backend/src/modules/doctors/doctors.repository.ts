import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { dbPool, SqlParam, withTransaction } from '../../config/db';
import { Gender } from '../../types/auth';

export interface DoctorDetailRow extends RowDataPacket {
  id: number;
  user_id: number;
  email: string;
  full_name: string;
  phone: string | null;
  gender: Gender | null;
  date_of_birth: string | null;
  address: string | null;
  avatar_url: string | null;
  is_active: number | boolean;
  specialty_id: number;
  specialty_name: string;
  experience_years: number;
  bio: string | null;
  is_available: number | boolean;
  created_at: Date;
}

interface CountRow extends RowDataPacket {
  total: number;
}

const DOCTOR_SELECT_SQL = `
  SELECT
    d.id,
    d.user_id,
    u.email,
    u.full_name,
    u.phone,
    u.gender,
    u.date_of_birth,
    u.address,
    u.avatar_url,
    u.is_active,
    d.specialty_id,
    s.name AS specialty_name,
    d.experience_years,
    d.bio,
    d.is_available,
    d.created_at
  FROM doctors d
  INNER JOIN users u ON u.id = d.user_id
  INNER JOIN specialties s ON s.id = d.specialty_id
`;

export async function findPublicDoctors(params: {
  specialtyId?: number;
  search?: string;
  page: number;
  limit: number;
}): Promise<{ rows: DoctorDetailRow[]; total: number }> {
  const conditions: string[] = [
    'u.is_active = TRUE',
    's.is_active = TRUE',
    'd.is_available = TRUE',
  ];
  const values: SqlParam[] = [];

  if (params.specialtyId !== undefined) {
    conditions.push('d.specialty_id = ?');
    values.push(params.specialtyId);
  }

  if (params.search) {
    conditions.push('(u.full_name LIKE ? OR s.name LIKE ? OR d.bio LIKE ?)');
    const like = `%${params.search}%`;
    values.push(like, like, like);
  }

  const whereClause = conditions.join(' AND ');

  const [countRows] = await dbPool.execute<CountRow[]>(
    `SELECT COUNT(*) AS total
     FROM doctors d
     INNER JOIN users u ON u.id = d.user_id
     INNER JOIN specialties s ON s.id = d.specialty_id
     WHERE ${whereClause}`,
    values,
  );
  const total = Number(countRows[0]?.total ?? 0);

  const offset = (params.page - 1) * params.limit;
  const [rows] = await dbPool.execute<DoctorDetailRow[]>(
    `${DOCTOR_SELECT_SQL}
     WHERE ${whereClause}
     ORDER BY d.id ASC
     LIMIT ${params.limit} OFFSET ${offset}`,
    values,
  );

  return { rows, total };
}

export async function findAdminDoctors(params: {
  specialtyId?: number;
  search?: string;
  isAvailable?: boolean;
  isActive?: boolean;
  page: number;
  limit: number;
}): Promise<{ rows: DoctorDetailRow[]; total: number }> {
  const conditions: string[] = ['1 = 1'];
  const values: SqlParam[] = [];

  if (params.specialtyId !== undefined) {
    conditions.push('d.specialty_id = ?');
    values.push(params.specialtyId);
  }

  if (params.search) {
    conditions.push('(u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ? OR s.name LIKE ?)');
    const like = `%${params.search}%`;
    values.push(like, like, like, like);
  }

  if (params.isAvailable !== undefined) {
    conditions.push('d.is_available = ?');
    values.push(params.isAvailable ? 1 : 0);
  }

  if (params.isActive !== undefined) {
    conditions.push('u.is_active = ?');
    values.push(params.isActive ? 1 : 0);
  }

  const whereClause = conditions.join(' AND ');

  const [countRows] = await dbPool.execute<CountRow[]>(
    `SELECT COUNT(*) AS total
     FROM doctors d
     INNER JOIN users u ON u.id = d.user_id
     INNER JOIN specialties s ON s.id = d.specialty_id
     WHERE ${whereClause}`,
    values,
  );
  const total = Number(countRows[0]?.total ?? 0);

  const offset = (params.page - 1) * params.limit;
  const [rows] = await dbPool.execute<DoctorDetailRow[]>(
    `${DOCTOR_SELECT_SQL}
     WHERE ${whereClause}
     ORDER BY d.id DESC
     LIMIT ${params.limit} OFFSET ${offset}`,
    values,
  );

  return { rows, total };
}

export async function findDoctorById(doctorId: number): Promise<DoctorDetailRow | null> {
  const [rows] = await dbPool.execute<DoctorDetailRow[]>(
    `${DOCTOR_SELECT_SQL} WHERE d.id = ? LIMIT 1`,
    [doctorId],
  );
  return rows[0] ?? null;
}

export async function createDoctorWithTransaction(data: {
  email: string;
  passwordHash: string;
  fullName: string;
  phone: string | null;
  gender: Gender | null;
  dateOfBirth: string | null;
  address: string | null;
  specialtyId: number;
  experienceYears: number;
  bio: string | null;
  isAvailable: boolean;
}): Promise<number> {
  return withTransaction(async (connection) => {
    const [userResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO users
         (email, password_hash, full_name, phone, gender, date_of_birth, address, role, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'DOCTOR', TRUE)`,
      [
        data.email,
        data.passwordHash,
        data.fullName,
        data.phone,
        data.gender,
        data.dateOfBirth,
        data.address,
      ],
    );

    const newUserId = userResult.insertId;

    const [doctorResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO doctors
         (user_id, specialty_id, experience_years, bio, is_available)
       VALUES (?, ?, ?, ?, ?)`,
      [
        newUserId,
        data.specialtyId,
        data.experienceYears,
        data.bio,
        data.isAvailable ? 1 : 0,
      ],
    );

    return doctorResult.insertId;
  });
}

export async function updateDoctorWithTransaction(
  doctorId: number,
  userId: number,
  data: {
    full_name?: string;
    phone?: string | null;
    gender?: Gender | null;
    date_of_birth?: string | null;
    address?: string | null;
    is_active?: boolean;
    specialty_id?: number;
    experience_years?: number;
    bio?: string | null;
    is_available?: boolean;
  },
): Promise<void> {
  await withTransaction(async (connection) => {
    const userFields: string[] = [];
    const userValues: SqlParam[] = [];

    if (data.full_name !== undefined) {
      userFields.push('full_name = ?');
      userValues.push(data.full_name);
    }
    if (data.phone !== undefined) {
      userFields.push('phone = ?');
      userValues.push(data.phone);
    }
    if (data.gender !== undefined) {
      userFields.push('gender = ?');
      userValues.push(data.gender);
    }
    if (data.date_of_birth !== undefined) {
      userFields.push('date_of_birth = ?');
      userValues.push(data.date_of_birth);
    }
    if (data.address !== undefined) {
      userFields.push('address = ?');
      userValues.push(data.address);
    }
    if (data.is_active !== undefined) {
      userFields.push('is_active = ?');
      userValues.push(data.is_active ? 1 : 0);
    }

    if (userFields.length > 0) {
      userValues.push(userId);
      await connection.execute(
        `UPDATE users SET ${userFields.join(', ')} WHERE id = ?`,
        userValues,
      );
    }

    const doctorFields: string[] = [];
    const doctorValues: SqlParam[] = [];

    if (data.specialty_id !== undefined) {
      doctorFields.push('specialty_id = ?');
      doctorValues.push(data.specialty_id);
    }
    if (data.experience_years !== undefined) {
      doctorFields.push('experience_years = ?');
      doctorValues.push(data.experience_years);
    }
    if (data.bio !== undefined) {
      doctorFields.push('bio = ?');
      doctorValues.push(data.bio);
    }
    if (data.is_available !== undefined) {
      doctorFields.push('is_available = ?');
      doctorValues.push(data.is_available ? 1 : 0);
    }

    if (doctorFields.length > 0) {
      doctorValues.push(doctorId);
      await connection.execute(
        `UPDATE doctors SET ${doctorFields.join(', ')} WHERE id = ?`,
        doctorValues,
      );
    }
  });
}
