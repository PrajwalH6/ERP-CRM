import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  removed: {
    type: Boolean,
    default: false,
  },

  createdBy: { type: mongoose.Schema.ObjectId, ref: 'Admin', autopopulate: true, required: true },
  number: {
    type: Number,
    required: true,
  },
  client: {
    type: mongoose.Schema.ObjectId,
    ref: 'Client',
    autopopulate: true,
    required: true,
  },
  invoice: {
    type: mongoose.Schema.ObjectId,
    ref: 'Invoice',
    required: true,
    autopopulate: true,
  },
  date: {
    type: Date,
    default: Date.now,
    required: true,
  },
  requestId: { type: String, select: false },
  requestFingerprint: { type: String, select: false },
  pdf: String,
  paymentMode: { type: mongoose.Schema.ObjectId, ref: 'PaymentMode' },
  amount: {
    type: Number,
    required: true,
  },
  currency: {
    type: String,
    default: 'NA',
    uppercase: true,
    required: true,
  },
  ref: {
    type: String,
  },
  description: {
    type: String,
  },
  updated: {
    type: Date,
    default: Date.now,
  },
  created: {
    type: Date,
    default: Date.now,
  },
});
paymentSchema.index({ invoice: 1, requestId: 1 }, { unique: true, partialFilterExpression: { requestId: { $type: 'string' } } });
paymentSchema.plugin(require('mongoose-autopopulate'), { functions: /^(find|findOne|findOneAndUpdate|findOneAndDelete|findOneAndReplace)$/ });

export interface IPayment {
  _id?: string;
  removed?: boolean;
  createdBy: string | { _id: string };
  number: number;
  client: string | { _id: string; name?: string };
  invoice: string | { _id: string; number?: number };
  date: Date;
  amount: number;
  currency?: string;
  paymentMode?: string;
  ref?: string;
  description?: string;
  created?: Date;
  updated?: Date;
}

const Payment = mongoose.model<IPayment>('Payment', paymentSchema);
module.exports = Payment;

export {};
