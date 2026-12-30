import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import * as invoicesController from './invoices.controller';

const router = Router();

// Public Webhook từ PayOS (không dùng JWT — xác thực bằng chữ ký PayOS Checksum Key)
router.post('/payos/webhook', asyncHandler(invoicesController.handlePayosWebhook));

export default router;
