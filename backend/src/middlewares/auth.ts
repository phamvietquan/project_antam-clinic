import { NextFunction, Request, Response } from 'express';
import { RowDataPacket } from 'mysql2';
import { dbPool } from '../config/db';
import { UserRole } from '../types/auth';
import { AppError } from '../utils/AppError';
import { verifyAccessToken } from '../utils/jwt';

interface AuthUserRow extends RowDataPacket {
  id: number;
  email: string;
  role: UserRole;
  is_active: number | boolean;
  doctor_id: number | null;
}

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'Vui lòng đăng nhập để tiếp tục');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError(401, 'Token xác thực không được để trống');
    }

    const payload = verifyAccessToken(token);

    const [rows] = await dbPool.execute<AuthUserRow[]>(
      `SELECT u.id, u.email, u.role, u.is_active, d.id AS doctor_id
       FROM users u
       LEFT JOIN doctors d ON d.user_id = u.id
       WHERE u.id = ?
       LIMIT 1`,
      [payload.userId],
    );

    const user = rows[0];
    if (!user) {
      throw new AppError(401, 'Tài khoản không tồn tại hoặc đã bị xóa');
    }

    if (!user.is_active) {
      throw new AppError(403, 'Tài khoản của bạn đã bị vô hiệu hóa');
    }

    req.user = {
      userId: user.id,
      email: user.email,
      role: user.role,
      doctorId: user.doctor_id ?? null,
    };

    next();
  } catch (error) {
    next(error);
  }
}

export function authorize(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, 'Vui lòng đăng nhập để tiếp tục'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new AppError(403, 'Bạn không có quyền truy cập chức năng này'));
      return;
    }

    next();
  };
}
