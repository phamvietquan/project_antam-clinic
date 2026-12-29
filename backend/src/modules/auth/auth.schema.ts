import { z } from 'zod';

export const emailSchema = z
  .string({ required_error: 'Vui lòng nhập email' })
  .trim()
  .toLowerCase()
  .email('Định dạng email không hợp lệ')
  .max(150, 'Email tối đa 150 ký tự');

export const passwordSchema = z
  .string({ required_error: 'Vui lòng nhập mật khẩu' })
  .min(8, 'Mật khẩu phải có tối thiểu 8 ký tự')
  .max(100, 'Mật khẩu tối đa 100 ký tự')
  .refine(
    (value) => /[A-Za-z]/.test(value) && /\d/.test(value),
    'Mật khẩu phải chứa ít nhất 1 chữ cái và 1 chữ số',
  );

export const optionalPhoneSchema = z
  .preprocess((val) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      return trimmed === '' ? null : trimmed;
    }
    return val;
  }, z.string().regex(/^\+?\d{9,15}$/, 'Số điện thoại không hợp lệ (gồm 9–15 chữ số)').nullable().optional());

export const registerBodySchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  full_name: z
    .string({ required_error: 'Vui lòng nhập họ và tên' })
    .trim()
    .min(2, 'Họ và tên tối thiểu 2 ký tự')
    .max(120, 'Họ và tên tối đa 120 ký tự'),
  phone: optionalPhoneSchema,
});

export const loginBodySchema = z.object({
  email: emailSchema,
  password: z
    .string({ required_error: 'Vui lòng nhập mật khẩu' })
    .min(1, 'Vui lòng nhập mật khẩu'),
});

export const googleAuthBodySchema = z.object({
  idToken: z
    .string({ required_error: 'Thiếu Google idToken' })
    .trim()
    .min(1, 'Google idToken không được để trống'),
});

export const refreshBodySchema = z.object({
  refreshToken: z
    .string({ required_error: 'Thiếu refreshToken' })
    .trim()
    .min(1, 'Refresh token không được để trống'),
});

export const forgotPasswordBodySchema = z.object({
  email: emailSchema,
});

export const verifyOtpBodySchema = z.object({
  email: emailSchema,
  otp: z
    .string({ required_error: 'Vui lòng nhập mã OTP' })
    .trim()
    .regex(/^\d{6}$/, 'Mã OTP phải gồm đúng 6 chữ số'),
});

export const resetPasswordBodySchema = z.object({
  resetToken: z
    .string({ required_error: 'Thiếu mã xác thực đặt lại mật khẩu' })
    .trim()
    .min(1, 'Mã xác thực đặt lại mật khẩu không được để trống'),
  newPassword: passwordSchema,
});

export type RegisterInput = z.infer<typeof registerBodySchema>;
export type LoginInput = z.infer<typeof loginBodySchema>;
export type GoogleAuthInput = z.infer<typeof googleAuthBodySchema>;
export type RefreshTokenInput = z.infer<typeof refreshBodySchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordBodySchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpBodySchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordBodySchema>;
