import type { Request, Response } from 'express';
const { removePayment } = require('@/services/paymentService');
const respond = require('./respond');

module.exports = (req: Request, res: Response) =>
  respond(res, () => removePayment(req.params.id), 'Payment deleted');
export {};
