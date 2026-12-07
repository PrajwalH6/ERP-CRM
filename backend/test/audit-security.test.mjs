import assert from 'node:assert/strict';
import test from 'node:test';
import { resolve } from 'node:path';
import { backendDir, require } from './load-source.mjs';

const auth = require(resolve(backendDir, 'src/controllers/middlewaresControllers/createAuthMiddleware/isValidAuthToken.ts'));
const fields = require(resolve(backendDir, 'src/controllers/middlewaresControllers/createCRUDController/buildSearchFields.ts'));
const { productionErrors } = require(resolve(backendDir, 'src/handlers/errorHandlers.ts'));
const jwt = require('jsonwebtoken');

const response = () => ({
  status(code) { this.code = code; return this; },
  json(body) { this.body = body; return this; },
});

test('missing, invalid and expired JWTs receive a generic 401', async () => {
  const secret = 'test-only-signing-key';
  process.env.AUDIT_JWT_TEST_SECRET = secret;
  try {
    const expired = jwt.sign({ id: '0123456789abcdef01234567' }, secret, { expiresIn: -10 });
    for (const header of ['', 'Bearer malformed', 'Bearer ' + expired]) {
      const res = response();
      await auth({ get: () => header }, res, assert.fail, { userModel: 'Admin', jwtSecret: 'AUDIT_JWT_TEST_SECRET' });
      assert.equal(res.code, 401);
      assert.equal(res.body.jwtExpired, true);
      assert.equal(res.body.error, undefined);
    }
  } finally {
    delete process.env.AUDIT_JWT_TEST_SECRET;
  }
});

test('production error handler keeps private diagnostics out of the response', () => {
  const res = response();
  productionErrors(new Error('private diagnostic text'), {}, res, assert.fail);
  assert.equal(res.code, 500);
  assert.deepEqual(res.body, { success: false, result: null, message: 'Internal server error' });
});

test('search treats punctuation literally and validates selected fields and length', () => {
  const model = { schema: { path: (field) => field === 'name' } };
  const regex = fields(model, { fields: 'name', q: 'Item (A)' }).$or[0].name.$regex;
  assert.equal(regex.test('Item (A)'), true);
  assert.equal(regex.test('Item A'), false);
  assert.equal(fields(model, { fields: 'unknown', q: 'sample' }), null);
  assert.equal(fields(model, { fields: 'name', q: 'a'.repeat(129) }), null);
});
