import { Router } from 'express';
import { createRateLimiter } from '../../middlewares/rateLimit';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import * as authController from './auth.controller';
import {
  forgotPasswordBodySchema,
  googleAuthBodySchema,
  loginBodySchema,
  refreshBodySchema,
  registerBodySchema,
  resetPasswordBodySchema,
  verifyOtpBodySchema,
} from './auth.schema';

const router = Router();

const otpRequestLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 5,
  message: 'Bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau 1 phút.',
});

const otpVerifyLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 10,
  message: 'Bạn thao tác xác thực quá nhiều lần. Vui lòng thử lại sau 1 phút.',
});

router.post(
  '/register',
  validate({ body: registerBodySchema }),
  asyncHandler(authController.register),
);

router.post(
  '/login',
  validate({ body: loginBodySchema }),
  asyncHandler(authController.login),
);

router.post(
  '/google',
  validate({ body: googleAuthBodySchema }),
  asyncHandler(authController.googleLogin),
);

router.post(
  '/refresh',
  validate({ body: refreshBodySchema }),
  asyncHandler(authController.refresh),
);

router.post(
  '/forgot-password',
  otpRequestLimiter,
  validate({ body: forgotPasswordBodySchema }),
  asyncHandler(authController.forgotPassword),
);

router.post(
  '/verify-otp',
  otpVerifyLimiter,
  validate({ body: verifyOtpBodySchema }),
  asyncHandler(authController.verifyOtp),
);

router.post(
  '/reset-password',
  validate({ body: resetPasswordBodySchema }),
  asyncHandler(authController.resetPassword),
);

export default router;
