import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import {
  ForgotPasswordInput,
  GoogleAuthInput,
  LoginInput,
  RefreshTokenInput,
  RegisterInput,
  ResetPasswordInput,
  VerifyOtpInput,
} from './auth.schema';
import * as authService from './auth.service';

export async function register(req: Request, res: Response): Promise<Response> {
  const data = await authService.registerPatient(req.body as RegisterInput);
  return sendSuccess(res, data, 'Đăng ký tài khoản bệnh nhân thành công', 201);
}

export async function login(req: Request, res: Response): Promise<Response> {
  const data = await authService.login(req.body as LoginInput);
  return sendSuccess(res, data, 'Đăng nhập thành công');
}

export async function googleLogin(req: Request, res: Response): Promise<Response> {
  const data = await authService.loginWithGoogle(req.body as GoogleAuthInput);
  return sendSuccess(res, data, 'Đăng nhập bằng Google thành công');
}

export async function refresh(req: Request, res: Response): Promise<Response> {
  const data = await authService.refreshAccessToken(req.body as RefreshTokenInput);
  return sendSuccess(res, data, 'Làm mới phiên đăng nhập thành công');
}

export async function forgotPassword(req: Request, res: Response): Promise<Response> {
  await authService.forgotPassword(req.body as ForgotPasswordInput);
  return sendSuccess(
    res,
    null,
    'Nếu email tồn tại trong hệ thống, mã xác nhận OTP 6 số đã được gửi tới hộp thư của bạn.',
  );
}

export async function verifyOtp(req: Request, res: Response): Promise<Response> {
  const data = await authService.verifyPasswordResetOtp(req.body as VerifyOtpInput);
  return sendSuccess(res, data, 'Xác thực mã OTP thành công');
}

export async function resetPassword(req: Request, res: Response): Promise<Response> {
  await authService.resetPassword(req.body as ResetPasswordInput);
  return sendSuccess(
    res,
    null,
    'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới.',
  );
}
