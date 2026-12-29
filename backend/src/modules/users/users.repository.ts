import { PoolConnection } from 'mysql2/promise';
import { dbPool, SqlParam, withTransaction } from '../../config/db';
import { Gender } from '../../types/auth';

export async function updateUserBasicProfile(
  userId: number,
  data: {
    full_name?: string;
    phone?: string | null;
    gender?: Gender | null;
    date_of_birth?: string | null;
    address?: string | null;
  },
  connection?: PoolConnection,
): Promise<void> {
  const fields: string[] = [];
  const values: SqlParam[] = [];

  if (data.full_name !== undefined) {
    fields.push('full_name = ?');
    values.push(data.full_name);
  }
  if (data.phone !== undefined) {
    fields.push('phone = ?');
    values.push(data.phone);
  }
  if (data.gender !== undefined) {
    fields.push('gender = ?');
    values.push(data.gender);
  }
  if (data.date_of_birth !== undefined) {
    fields.push('date_of_birth = ?');
    values.push(data.date_of_birth);
  }
  if (data.address !== undefined) {
    fields.push('address = ?');
    values.push(data.address);
  }

  if (fields.length === 0) return;

  values.push(userId);
  const executor = connection ?? dbPool;
  await executor.execute(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
}

export async function updateDoctorOwnProfile(
  userId: number,
  data: {
    full_name?: string;
    phone?: string | null;
    gender?: Gender | null;
    date_of_birth?: string | null;
    address?: string | null;
    experience_years?: number;
    bio?: string | null;
  },
): Promise<void> {
  await withTransaction(async (connection) => {
    await updateUserBasicProfile(
      userId,
      {
        full_name: data.full_name,
        phone: data.phone,
        gender: data.gender,
        date_of_birth: data.date_of_birth,
        address: data.address,
      },
      connection,
    );

    const doctorFields: string[] = [];
    const doctorValues: SqlParam[] = [];

    if (data.experience_years !== undefined) {
      doctorFields.push('experience_years = ?');
      doctorValues.push(data.experience_years);
    }
    if (data.bio !== undefined) {
      doctorFields.push('bio = ?');
      doctorValues.push(data.bio);
    }

    if (doctorFields.length > 0) {
      doctorValues.push(userId);
      await connection.execute(
        `UPDATE doctors SET ${doctorFields.join(', ')} WHERE user_id = ?`,
        doctorValues,
      );
    }
  });
}
