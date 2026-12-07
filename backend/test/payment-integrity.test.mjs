import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { globSync } from 'glob';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { backendDir, require } from './load-source.mjs';

const service = require(resolve(backendDir, 'src/services/paymentService.ts'));

test('payment math preserves exact status at the balance boundary', () => {
  assert.deepEqual(service.nextBalance(110, 10, 70, 30), { credit: 100, paymentStatus: 'paid' });
  assert.deepEqual(service.nextBalance(110, 10, 100, -0.01), { credit: 99.99, paymentStatus: 'partially' });
  assert.throws(() => service.nextBalance(110, 10, 100, 0.01), { status: 409 });
  assert.throws(() => service.nextBalance(110, 10, 0, -1), { status: 409 });
});

test('replica set protects concurrent payments and rolls back failed writes', {
  skip: !process.env.PAYMENT_TEST_URI,
}, async () => {
  const uri = new URL(process.env.PAYMENT_TEST_URI);
  assert.equal(uri.hostname, '127.0.0.1');
  assert.match(uri.pathname, /^\/idurar_payment_qa_[a-z0-9]+$/);
  const mongoose = require('mongoose');
  for (const model of globSync('src/models/{appModels,coreModels}/*.ts', { cwd: backendDir, absolute: true })) require(model);
  await mongoose.connect(uri.href);
  try {
    const hello = await mongoose.connection.db.admin().command({ hello: 1 });
    assert.ok(hello.setName);
    const Invoice = mongoose.model('Invoice');
    const Payment = mongoose.model('Payment');
    await Promise.all([Invoice.init(), Payment.init()]);
    const client = new mongoose.Types.ObjectId();
    const owner = new mongoose.Types.ObjectId();
    const invoice = new mongoose.Types.ObjectId();
    await Invoice.collection.insertOne({ _id: invoice, client, total: 100, credit: 0, discount: 0, removed: false, payment: [] });
    const request = (amount, number = 1) => ({ invoice, amount, number, requestId: randomUUID() });
    const first = request(40);
    const twins = await Promise.all([service.createPayment(first, owner), service.createPayment(first, owner)]);
    assert.equal(String(twins[0]._id), String(twins[1]._id));
    await assert.rejects(service.createPayment({ ...first, amount: 41 }, owner), { status: 409 });

    const attempts = await Promise.allSettled([service.createPayment(request(60, 2), owner), service.createPayment(request(60, 3), owner)]);
    assert.equal(attempts.filter(x => x.status === 'fulfilled').length, 1);
    assert.equal(attempts.find(x => x.status === 'rejected').reason.status, 409);
    assert.equal((await Invoice.collection.findOne({ _id: invoice })).credit, 100);
    const second = attempts.find(x => x.status === 'fulfilled').value;
    const edits = await Promise.allSettled([service.updatePayment(second._id, { amount: 50 }), service.removePayment(second._id)]);
    assert.equal(edits[1].status, 'fulfilled');
    assert.equal((await Invoice.collection.findOne({ _id: invoice })).credit, 40);

    await assert.rejects(service.createPayment({ ...request(10), number: undefined }, owner), { name: 'ValidationError' });
    const result = await Invoice.collection.findOne({ _id: invoice });
    assert.equal(result.credit, 40);
    assert.equal(result.paymentStatus, 'partially');
    assert.deepEqual(result.payment.map(String), [String(twins[0]._id)]);
    assert.equal(await Payment.countDocuments({ invoice, removed: false }), 1);
    await assert.rejects(service.createPayment({ ...first, amount: 41 }, owner), { status: 409 });
  } finally {
    await mongoose.disconnect();
  }
});
