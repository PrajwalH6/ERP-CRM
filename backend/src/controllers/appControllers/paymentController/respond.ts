import type { Response } from 'express';
const mongoose = require('mongoose');
const { PaymentError } = require('@/services/paymentService');

const respond = async (res: Response, operation: () => Promise<any>, message: string) => {
  try {
    const payment = await operation();
    const hydrated = await mongoose.model('Payment').findById(payment._id);
    const result = (hydrated || payment).toObject();
    delete result.requestId;
    delete result.requestFingerprint;
    return res.status(200).json({ success: true, result, message });
  } catch (error) {
    if (error instanceof PaymentError) {
      const failure = error as { status: number; message: string };
      return res.status(failure.status).json({ success: false, result: null, message: failure.message });
    }
    if ((error as { code?: number })?.code === 20) {
      return res.status(503).json({ success: false, result: null, message: 'Payments require a MongoDB replica set or sharded cluster.' });
    }
    throw error;
  }
};
module.exports = respond;
export {};
