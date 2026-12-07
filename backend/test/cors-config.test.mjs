import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import test from 'node:test';
import { backendDir, require } from './load-source.mjs';

const { getCorsConfiguration } = require(resolve(backendDir, 'src/config/cors.ts'));
const frontend = 'https://erp-crm-navy.vercel.app';

test('explicit Render settings canonicalize exact origins and ignore unsafe entries', () => {
  const result = getCorsConfiguration({
    NODE_ENV: 'production',
    CORS_ORIGINS: ' "' + frontend + '/", ' + frontend + ', https://preview.example.com/, *, null, https://*.example.com, https://user:pass@example.com, https://example.com/path, https://example.com?x=1',
    APP_FRONTEND_URL: 'https://unrelated.example.com',
  });
  assert.deepEqual(result.origins, [frontend, 'https://preview.example.com']);
  assert.equal(result.source, 'CORS_ORIGINS');
  assert.equal(result.rejectedCount, 6);
});

test('production uses the explicit frontend URL only when the CORS setting is absent', () => {
  assert.deepEqual(getCorsConfiguration({ NODE_ENV: 'production', APP_FRONTEND_URL: frontend + '/' }).origins, [frontend]);
  assert.deepEqual(getCorsConfiguration({ NODE_ENV: 'production' }).origins, []);
  assert.deepEqual(getCorsConfiguration({ NODE_ENV: 'production', CORS_ORIGINS: '*', APP_FRONTEND_URL: frontend }).origins, []);
  assert.deepEqual(getCorsConfiguration({ NODE_ENV: 'development' }).origins, ['http://localhost:3000', 'http://127.0.0.1:3000']);
});
