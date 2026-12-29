import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { dbPool } from '../../config/db';
import { Gender, UserRole } from '../../types/auth';

export interface UserWithDoctorRow extends RowDataPacket {
  id: number;
  email: string;
  password_hash: string | null;
  google_id: string | null;
  avatar_url: string | null;
  full_name: string;
  phone: string | null;
  gender: Gender | null;
  date_of_birth: string | null;
  address: string | null;
  role: UserRole;
  otp_hash: string | null;
  otp_expires_at: Date | null;
  otp_is_expired: number;
  otp_attempts: number;
  is_active: number | boolean;
  created_at: Date;
  doctor_id: number | null;
  specialty_id: number | null;
  specialty_name: string | null;
  experience_years: number | null;
  bio: string | null;
  is_available: number | boolean | null;
}

const USER_SELECT_SQL = `
  SELECT
    u.id,
    u.email,
    u.password_hash,
    u.google_id,
    u.avatar_url,
    u.full_name,
    u.phone,
    u.gender,
    u.date_of_birth,
    u.address,
    u.role,
    u.otp_hash,
    u.otp_expires_at,
    CASE
      WHEN u.otp_expires_at IS NULL THEN 1
      WHEN u.otp_expires_at <= NOW() THEN 1
      ELSE 0
    END AS otp_is_expired,
    u.otp_attempts,
    u.is_active,
    u.created_at,
    d.id AS doctor_id,
    d.specialty_id,
    s.name AS specialty_name,
    d.experience_years,
    d.bio,
    d.is_available
  FROM users u
  LEFT JOIN doctors d ON d.user_id = u.id
  LEFT JOIN specialties s ON s.id = d.specialty_id
`;

export async function findUserByEmail(email: string): Promise<UserWithDoctorRow | null> {
  const [rows] = await dbPool.execute<UserWithDoctorRow[]>(
    `${USER_SELECT_SQL} WHERE u.email = ? LIMIT 1`,
    [email],
  );
  return rows[0] ?? null;
}

export async function findUserById(id: number): Promise<UserWithDoctorRow | null> {
  const [rows] = await dbPool.execute<UserWithDoctorRow[]>(
    `${USER_SELECT_SQL} WHERE u.id = ? LIMIT 1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function findUserByGoogleIdOrEmail(
  googleId: string,
  email: string,
): Promise<UserWithDoctorRow | null> {
  const [rows] = await dbPool.execute<UserWithDoctorRow[]>(
    `${USER_SELECT_SQL} WHERE u.google_id = ? OR u.email = ? LIMIT 1`,
    [googleId, email],
  );
  return rows[0] ?? null;
}

export async function createPatientUser(params: {
  email: string;
  passwordHash: string;
  fullName: string;
  phone: string | null;
}): Promise<number> {
  const [result] = await dbPool.execute<ResultSetHeader>(
    `INSERT INTO users (email, password_hash, full_name, phone, role, is_active)
     VALUES (?, ?, ?, ?, 'PATIENT', TRUE)`,
    [params.email, params.passwordHash, params.fullName, params.phone],
  );
  return result.insertId;
}

export async function createGooglePatientUser(params: {
  email: string;
  googleId: string;
  avatarUrl: string | null;
  fullName: string;
}): Promise<number> {
  const [result] = await dbPool.execute<ResultSetHeader>(
    `INSERT INTO users (email, password_hash, google_id, avatar_url, full_name, role, is_active)
     VALUES (?, NULL, ?, ?, ?, 'PATIENT', TRUE)`,
    [params.email, params.googleId, params.avatarUrl, params.fullName],
  );
  return result.insertId;
}

export async function linkGoogleAccount(
  userId: number,
  googleId: string,
  avatarUrl: string | null,
): Promise<void> {
  await dbPool.execute(
    `UPDATE users
     SET google_id = COALESCE(google_id, ?),
         avatar_url = COALESCE(avatar_url, ?)
     WHERE id = ?`,
    [googleId, avatarUrl, userId],
  );
}

export async function savePasswordResetOtp(userId: number, otpHash: string): Promise<void> {
  await dbPool.execute(
    `UPDATE users
     SET otp_hash = ?,
         otp_expires_at = DATE_ADD(NOW(), INTERVAL 10 MINUTE),
         otp_attempts = 0
     WHERE id = ?`,
    [otpHash, userId],
  );
}

export async function incrementOtpAttempts(userId: number): Promise<void> {
  await dbPool.execute(
    `UPDATE users SET otp_attempts = otp_attempts + 1 WHERE id = ?`,
    [userId],
  );
}

export async function clearPasswordResetOtp(userId: number): Promise<void> {
  await dbPool.execute(
    `UPDATE users
     SET otp_hash = NULL,
         otp_expires_at = NULL,
         otp_attempts = 0
     WHERE id = ?`,
    [userId],
  );
}

export async function updatePasswordAndClearOtp(
  userId: number,
  passwordHash: string,
): Promise<void> {
  await dbPool.execute(
    `UPDATE users
     SET password_hash = ?,
         otp_hash = NULL,
         otp_expires_at = NULL,
         otp_attempts = 0
     WHERE id = ?`,
    [passwordHash, userId],
  );
}
