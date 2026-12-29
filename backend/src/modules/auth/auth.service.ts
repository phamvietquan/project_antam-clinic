import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import { env } from '../../config/env';
import { sendPasswordResetOtpEmail } from '../../config/mailer';
import { Gender, UserRole } from '../../types/auth';
import { AppError } from '../../utils/AppError';
import {
  signAccessToken,
  signRefreshToken,
  signResetToken,
  verifyRefreshToken,
  verifyResetToken,
} from '../../utils/jwt';
import * as authRepo from './auth.repository';
import {
  ForgotPasswordInput,
  GoogleAuthInput,
  LoginInput,
  RefreshTokenInput,
  RegisterInput,
  ResetPasswordInput,
  VerifyOtpInput,
} from './auth.schema';

const BCRYPT_SALT_ROUNDS = 10;
const MAX_OTP_ATTEMPTS = 5;

export interface PublicDoctorProfile {
  id: number;
  specialty_id: number;
  specialty_name: string | null;
  experience_years: number;
  bio: string | null;
  is_available: boolean;
}

export interface PublicUser {
  id: number;
  email: string;
  full_name: string;
  phone: string | null;
  gender: Gender | null;
  date_of_birth: string | null;
  address: string | null;
  avatar_url: string | null;
  role: UserRole;
  has_password: boolean;
  needs_phone: boolean;
  created_at: Date;
  doctor_profile?: PublicDoctorProfile;
}

export interface AuthTokenResponse {
  accessToken: string;
  refreshToken: string;
  user: PublicUser;
}

export function mapUserRowToPublic(row: authRepo.UserWithDoctorRow): PublicUser {
  const user: PublicUser = {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    phone: row.phone,
    gender: row.gender,
    date_of_birth: row.date_of_birth,
    address: row.address,
    avatar_url: row.avatar_url,
    role: row.role,
    has_password: Boolean(row.password_hash),
    needs_phone: !row.phone,
    created_at: row.created_at,
  };

  if (row.role === 'DOCTOR' && row.doctor_id !== null && row.specialty_id !== null) {
    user.doctor_profile = {
      id: row.doctor_id,
      specialty_id: row.specialty_id,
      specialty_name: row.specialty_name,
      experience_years: Number(row.experience_years ?? 0),
      bio: row.bio,
      is_available: Boolean(row.is_available),
    };
  }

  return user;
}

function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

function safeCompareHash(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function buildAuthResponse(row: authRepo.UserWithDoctorRow): AuthTokenResponse {
  const tokenPayload = {
    userId: row.id,
    email: row.email,
    role: row.role,
  };

  return {
    accessToken: signAccessToken(tokenPayload),
    refreshToken: signRefreshToken(tokenPayload),
    user: mapUserRowToPublic(row),
  };
}

export async function registerPatient(input: RegisterInput): Promise<AuthTokenResponse> {
  const existing = await authRepo.findUserByEmail(input.email);
  if (existing) {
    throw new AppError(409, 'Email này đã được đăng ký trong hệ thống');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);
  const newUserId = await authRepo.createPatientUser({
    email: input.email,
    passwordHash,
    fullName: input.full_name,
    phone: input.phone ?? null,
  });

  const created = await authRepo.findUserById(newUserId);
  if (!created) {
    throw new AppError(500, 'Không thể khởi tạo tài khoản, vui lòng thử lại');
  }

  return buildAuthResponse(created);
}

export async function login(input: LoginInput): Promise<AuthTokenResponse> {
  const user = await authRepo.findUserByEmail(input.email);
  if (!user) {
    throw new AppError(401, 'Email hoặc mật khẩu không chính xác');
  }

  if (!user.is_active) {
    throw new AppError(403, 'Tài khoản của bạn đã bị khóa hoặc vô hiệu hóa');
  }

  if (!user.password_hash) {
    throw new AppError(
      401,
      'Tài khoản này đăng ký bằng Google và chưa đặt mật khẩu. Vui lòng đăng nhập bằng Google hoặc sử dụng chức năng Quên mật khẩu để tạo mật khẩu mới.',
    );
  }

  const isMatch = await bcrypt.compare(input.password, user.password_hash);
  if (!isMatch) {
    throw new AppError(401, 'Email hoặc mật khẩu không chính xác');
  }

  return buildAuthResponse(user);
}

export async function loginWithGoogle(input: GoogleAuthInput): Promise<AuthTokenResponse> {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new AppError(503, 'Tính năng đăng nhập bằng Google chưa được cấu hình trên máy chủ');
  }

  const client = new OAuth2Client(env.GOOGLE_CLIENT_ID);
  let googlePayload;

  try {
    const ticket = await client.verifyIdToken({
      idToken: input.idToken,
      audience: env.GOOGLE_CLIENT_ID,
    });
    googlePayload = ticket.getPayload();
  } catch {
    throw new AppError(401, 'Google token không hợp lệ hoặc đã hết hạn');
  }

  if (!googlePayload || !googlePayload.sub || !googlePayload.email || !googlePayload.email_verified) {
    throw new AppError(401, 'Không thể xác thực thông tin email từ tài khoản Google');
  }

  const normalizedEmail = googlePayload.email.trim().toLowerCase();
  const googleId = googlePayload.sub;
  const avatarUrl = googlePayload.picture ?? null;
  const fullName = (googlePayload.name ?? normalizedEmail.split('@')[0]).trim().slice(0, 120);

  let user = await authRepo.findUserByGoogleIdOrEmail(googleId, normalizedEmail);

  if (!user) {
    const newUserId = await authRepo.createGooglePatientUser({
      email: normalizedEmail,
      googleId,
      avatarUrl,
      fullName,
    });
    user = await authRepo.findUserById(newUserId);
  } else {
    if (!user.is_active) {
      throw new AppError(403, 'Tài khoản của bạn đã bị khóa hoặc vô hiệu hóa');
    }

    if (!user.google_id || (!user.avatar_url && avatarUrl)) {
      await authRepo.linkGoogleAccount(user.id, googleId, avatarUrl);
      user = await authRepo.findUserById(user.id);
    }
  }

  if (!user) {
    throw new AppError(500, 'Không thể hoàn tất đăng nhập Google');
  }

  return buildAuthResponse(user);
}

export async function refreshAccessToken(
  input: RefreshTokenInput,
): Promise<{ accessToken: string; refreshToken: string; user: PublicUser }> {
  const payload = verifyRefreshToken(input.refreshToken);
  const user = await authRepo.findUserById(payload.userId);

  if (!user) {
    throw new AppError(401, 'Tài khoản không tồn tại');
  }

  if (!user.is_active) {
    throw new AppError(403, 'Tài khoản của bạn đã bị vô hiệu hóa');
  }

  return buildAuthResponse(user);
}

export async function forgotPassword(input: ForgotPasswordInput): Promise<void> {
  const user = await authRepo.findUserByEmail(input.email);

  // Luôn trả 200 ở controller dù email không tồn tại hoặc đã khóa để chống dò tài khoản (FR-01.4)
  if (!user || !user.is_active) {
    return;
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  const otpHash = hashOtp(otp);

  await authRepo.savePasswordResetOtp(user.id, otpHash);
  await sendPasswordResetOtpEmail(user.email, user.full_name, otp);
}

export async function verifyPasswordResetOtp(
  input: VerifyOtpInput,
): Promise<{ resetToken: string }> {
  const user = await authRepo.findUserByEmail(input.email);

  if (!user || !user.is_active || !user.otp_hash) {
    throw new AppError(400, 'Mã OTP không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu gửi lại mã mới.');
  }

  if (Boolean(user.otp_is_expired) || user.otp_attempts >= MAX_OTP_ATTEMPTS) {
    await authRepo.clearPasswordResetOtp(user.id);
    throw new AppError(
      400,
      'Mã OTP đã hết hạn hoặc nhập sai quá 5 lần. Vui lòng yêu cầu gửi lại mã mới.',
    );
  }

  const incomingHash = hashOtp(input.otp);
  if (!safeCompareHash(incomingHash, user.otp_hash)) {
    const nextAttempts = user.otp_attempts + 1;
    if (nextAttempts >= MAX_OTP_ATTEMPTS) {
      await authRepo.clearPasswordResetOtp(user.id);
      throw new AppError(
        400,
        'Bạn đã nhập sai OTP quá 5 lần. Mã OTP đã bị vô hiệu hóa, vui lòng yêu cầu gửi lại mã mới.',
      );
    }

    await authRepo.incrementOtpAttempts(user.id);
    throw new AppError(
      400,
      `Mã OTP không chính xác. Bạn còn ${MAX_OTP_ATTEMPTS - nextAttempts} lần thử.`,
    );
  }

  const resetToken = signResetToken({
    userId: user.id,
    email: user.email,
  });

  return { resetToken };
}

export async function resetPassword(input: ResetPasswordInput): Promise<void> {
  const payload = verifyResetToken(input.resetToken);
  const user = await authRepo.findUserById(payload.userId);

  if (!user || !user.is_active || user.email !== payload.email) {
    throw new AppError(400, 'Mã đặt lại mật khẩu không hợp lệ');
  }

  // Đảm bảo resetToken chỉ được sử dụng 1 lần duy nhất
  if (!user.otp_hash) {
    throw new AppError(400, 'Mã đặt lại mật khẩu đã được sử dụng hoặc đã hết hạn');
  }

  const newPasswordHash = await bcrypt.hash(input.newPassword, BCRYPT_SALT_ROUNDS);
  await authRepo.updatePasswordAndClearOtp(user.id, newPasswordHash);
}
