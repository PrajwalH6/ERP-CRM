import { createHash } from 'node:crypto';
import type { ClientSession } from 'mongoose';

const mongoose = require('mongoose');
const { calculate } = require('@/helpers');

class PaymentError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

function validateAmount(amount: unknown): number {
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0 ||
      calculate.add(amount, 0) !== amount) {
    throw new PaymentError(400, 'Enter a positive payment amount with at most two decimal places.');
  }
  return amount;
}

function nextBalance(total: number, discount: number, credit: number, change: number) {
  const due = calculate.sub(total, discount);
  const next = calculate.add(credit, change);
  if (next < 0 || (change > 0 && next > due)) {
    throw new PaymentError(409, 'The payment would leave an invalid invoice balance.');
  }
  return { credit: next, paymentStatus: next >= due ? 'paid' : next > 0 ? 'partially' : 'unpaid' };
}

function validateId(id: unknown) {
  if (!mongoose.isObjectIdOrHexString(id)) throw new PaymentError(400, 'Invalid record identifier.');
}

async function loadInvoice(id: unknown, session: ClientSession) {
  const invoice = await mongoose.model('Invoice').findOne({ _id: id, removed: false })
    .setOptions({ autopopulate: false }).session(session);
  if (!invoice) throw new PaymentError(404, 'Invoice not found.');
  return invoice;
}

async function loadPayment(id: unknown, session: ClientSession) {
  const payment = await mongoose.model('Payment').findOne({ _id: id, removed: false })
    .setOptions({ autopopulate: false }).session(session);
  if (!payment) throw new PaymentError(404, 'Payment not found.');
  return payment;
}

function paymentFields(data: Record<string, unknown>) {
  return Object.fromEntries(['number', 'date', 'paymentMode', 'ref', 'description'].filter((field) => data[field] !== undefined).map((field) => [field, data[field]]));
}

async function createPayment(data: Record<string, unknown>, adminId: unknown) {
  const amount = validateAmount(data.amount);
  validateId(data.invoice);
  const key = data.requestId;
  if (key !== undefined && (typeof key !== 'string' || !/^[A-Za-z0-9_-]{16,80}$/.test(key))) {
    throw new PaymentError(400, 'Invalid payment request identifier.');
  }
  const fields = paymentFields(data);
  const fingerprint = createHash('sha256').update(JSON.stringify({ ...fields, amount })).digest('hex');
  return mongoose.connection.transaction(async (session: ClientSession) => {
    const Model = mongoose.model('Payment');
    const invoice = await loadInvoice(data.invoice, session);
    if (key) {
      const previous = await Model.findOne({ invoice: invoice._id, requestId: key })
        .setOptions({ autopopulate: false }).session(session).select('+requestFingerprint');
      if (previous) {
        if (previous.removed || previous.requestFingerprint !== fingerprint) {
          throw new PaymentError(409, 'This payment request identifier has already been used.');
        }
        return previous;
      }
    }
    const balance = nextBalance(invoice.total, invoice.discount, invoice.credit, amount);
    const payment = new Model({
      ...fields, amount, invoice: invoice._id, client: invoice.client,
      createdBy: adminId, currency: invoice.currency,
      ...(key ? { requestId: key, requestFingerprint: fingerprint } : {}),
    });
    payment.pdf = 'payment-' + payment._id + '.pdf';
    // All mutations of a payment touch its invoice in the same transaction.
    // A conflicting request retries against the committed balance.
    await mongoose.model('Invoice').updateOne({ _id: invoice._id }, {
      $set: balance, $push: { payment: payment._id },
    }, { session });
    return payment.save({ session });
  });
}

async function updatePayment(id: unknown, data: Record<string, unknown>) {
  validateId(id);
  const amount = validateAmount(data.amount);
  return mongoose.connection.transaction(async (session: ClientSession) => {
    const payment = await loadPayment(id, session);
    const invoice = await loadInvoice(payment.invoice, session);
    const balance = nextBalance(invoice.total, invoice.discount, invoice.credit, calculate.sub(amount, payment.amount));
    await mongoose.model('Invoice').updateOne({ _id: invoice._id }, { $set: balance }, { session });
    payment.set({ ...paymentFields(data), amount, updated: new Date() });
    return payment.save({ session });
  });
}

async function removePayment(id: unknown) {
  validateId(id);
  return mongoose.connection.transaction(async (session: ClientSession) => {
    const payment = await loadPayment(id, session);
    const invoice = await loadInvoice(payment.invoice, session);
    const balance = nextBalance(invoice.total, invoice.discount, invoice.credit, -payment.amount);
    await mongoose.model('Invoice').updateOne({ _id: invoice._id }, {
      $set: balance, $pull: { payment: payment._id },
    }, { session });
    payment.removed = true;
    return payment.save({ session });
  });
}

module.exports = { PaymentError, createPayment, updatePayment, removePayment, nextBalance };
export {};
