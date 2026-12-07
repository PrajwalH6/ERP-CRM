import type { Request, Response } from 'express';
import type { AuthenticatedRequest } from '@/types/common';
const { createPayment } = require('@/services/paymentService');
const respond = require('./respond');

module.exports = (req: Request, res: Response) =>
  respond(res, () => createPayment(req.body ?? {}, (req as AuthenticatedRequest).admin?._id), 'Payment recorded');
export {};
