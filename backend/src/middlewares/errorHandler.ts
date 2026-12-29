import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { AppError, ErrorDetail } from '../utils/AppError';

interface MySqlError extends Error {
  code?: string;
  errno?: number;
  sqlMessage?: string;
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, `Không tìm thấy đường dẫn ${req.method} ${req.originalUrl}`));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): Response {
  let statusCode = 500;
  let message = 'Lỗi hệ thống nội bộ';
  let errors: ErrorDetail[] | undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Dữ liệu đầu vào không hợp lệ';
    errors = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
  } else if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    statusCode = 400;
    message = 'Định dạng JSON không hợp lệ';
  } else if (err && typeof err === 'object' && 'code' in err) {
    const dbErr = err as MySqlError;
    if (dbErr.code === 'ER_DUP_ENTRY') {
      statusCode = 409;
      message = 'Dữ liệu bị trùng lặp';
    } else if (dbErr.code === 'ER_NO_REFERENCED_ROW_2') {
      statusCode = 400;
      message = 'Dữ liệu tham chiếu không tồn tại';
    } else if (dbErr.code === 'ER_ROW_IS_REFERENCED_2') {
      statusCode = 409;
      message = 'Không thể xóa dữ liệu đang được sử dụng';
    }
  }

  if (statusCode >= 500 && env.NODE_ENV !== 'test') {
    console.error('[Unhandled Error]', err);
  }

  return res.status(statusCode).json({
    success: false,
    message,
    ...(errors && errors.length > 0 ? { errors } : {}),
  });
}
