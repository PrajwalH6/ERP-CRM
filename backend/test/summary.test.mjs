import assert from 'node:assert/strict';
import test from 'node:test';
import { backendDir, require } from './load-source.mjs';
import { resolve } from 'node:path';

const summary = require(resolve(backendDir, 'src/controllers/middlewaresControllers/createCRUDController/summary.ts'));

function response() {
  return {
    status(code) {
      this.code = code;
      return this;
    },
    json(body) {
      this.body = body;
    },
  };
}

test('summary returns zero counts for an empty collection without a filter', async () => {
  const res = response();
  const model = {
    countDocuments(query) {
      assert.deepEqual(query, { removed: false });
      return { exec: async () => 0 };
    },
  };
  await summary(model, { query: {} }, res);
  assert.equal(res.code, 200);
  assert.deepEqual(res.body.result, { countFilter: 0, countAllDocs: 0 });
});

test('summary rejects filters that are not model fields', async () => {
  const res = response();
  const model = { schema: { path: () => undefined } };
  await summary(model, { query: { filter: 'unknown', equal: 'draft' } }, res);
  assert.equal(res.code, 400);
});
