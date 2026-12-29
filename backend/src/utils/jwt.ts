import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { UserRole } from '../types/auth';
import { AppError } from './AppError';

export interface AccessTokenPayload {
  userId: number;
  email: string;
  role: UserRole;
  type: 'access';
}

export interface RefreshTokenPayload {
  userId: number;
  email: string;
  role: UserRole;
  type: 'refresh';
}

export interface ResetTokenPayload {
  userId: number;
  email: string;
  scope: 'password_reset';
}

export function signAccessToken(payload: Omit<AccessTokenPayload, 'type'>): string {
  const options: SignOptions = {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign({ ...payload, type: 'access' }, env.JWT_ACCESS_SECRET, options);
}

export function signRefreshToken(payload: Omit<RefreshTokenPayload, 'type'>): string {
  const options: SignOptions = {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign({ ...payload, type: 'refresh' }, env.JWT_REFRESH_SECRET, options);
}

export function signResetToken(payload: Omit<ResetTokenPayload, 'scope'>): string {
  return jwt.sign({ ...payload, scope: 'password_reset' }, env.JWT_RESET_SECRET, {
    expiresIn: '5m',
  });
}

function handleJwtVerifyError(error: unknown, expiredMessage: string, invalidMessage: string): never {
  if (error instanceof jwt.TokenExpiredError) {
    throw new AppError(401, expiredMessage);
  }
  throw new AppError(401, invalidMessage);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;
    if (
      typeof decoded !== 'object' ||
      decoded.type !== 'access' ||
      typeof decoded.userId !== 'number' ||
      typeof decoded.email !== 'string' ||
      typeof decoded.role !== 'string'
    ) {
      throw new AppError(401, 'Access token không hợp lệ');
    }
    return {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role as UserRole,
      type: 'access',
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    handleJwtVerifyError(
      error,
      'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại',
      'Access token không hợp lệ',
    );
  }
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET) as JwtPayload;
    if (
      typeof decoded !== 'object' ||
      decoded.type !== 'refresh' ||
      typeof decoded.userId !== 'number' ||
      typeof decoded.email !== 'string' ||
      typeof decoded.role !== 'string'
    ) {
      throw new AppError(401, 'Refresh token không hợp lệ');
    }
    return {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role as UserRole,
      type: 'refresh',
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    handleJwtVerifyError(
      error,
      'Refresh token đã hết hạn, vui lòng đăng nhập lại',
      'Refresh token không hợp lệ',
    );
  }
}

export function verifyResetToken(token: string): ResetTokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_RESET_SECRET) as JwtPayload;
    if (
      typeof decoded !== 'object' ||
      decoded.scope !== 'password_reset' ||
      typeof decoded.userId !== 'number' ||
      typeof decoded.email !== 'string'
    ) {
      throw new AppError(400, 'Mã đặt lại mật khẩu không hợp lệ');
    }
    return {
      userId: decoded.userId,
      email: decoded.email,
      scope: 'password_reset',
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (error instanceof jwt.TokenExpiredError) {
      throw new AppError(400, 'Phiên đặt lại mật khẩu đã hết hạn (quá 5 phút), vui lòng thực hiện lại');
    }
    throw new AppError(400, 'Mã đặt lại mật khẩu không hợp lệ');
  }
}
