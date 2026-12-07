import type { Request, Response } from 'express';
const { updatePayment } = require('@/services/paymentService');
const respond = require('./respond');

module.exports = (req: Request, res: Response) =>
  respond(res, () => updatePayment(req.params.id, req.body ?? {}), 'Payment updated');
export {};
