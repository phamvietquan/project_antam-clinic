import { PayOS } from '@payos/node';
import { AppError } from '../utils/AppError';
import { env } from './env';

let cachedPayosClient: PayOS | null = null;

export function isPayosConfigured(): boolean {
  return Boolean(
    env.PAYOS_CLIENT_ID.trim() &&
      env.PAYOS_API_KEY.trim() &&
      env.PAYOS_CHECKSUM_KEY.trim(),
  );
}

export function getPayosClient(): PayOS {
  if (!isPayosConfigured()) {
    throw new AppError(
      503,
      'Cổng thanh toán PayOS chưa được cấu hình (thiếu PAYOS_CLIENT_ID, PAYOS_API_KEY hoặc PAYOS_CHECKSUM_KEY trong .env)',
    );
  }

  if (!cachedPayosClient) {
    cachedPayosClient = new PayOS({
      clientId: env.PAYOS_CLIENT_ID.trim(),
      apiKey: env.PAYOS_API_KEY.trim(),
      checksumKey: env.PAYOS_CHECKSUM_KEY.trim(),
    });
  }

  return cachedPayosClient;
}
