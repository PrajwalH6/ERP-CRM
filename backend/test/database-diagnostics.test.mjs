import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import test from 'node:test';
import { backendDir, require } from './load-source.mjs';

const { describeMongoError, describeDatabaseSetting } = require(resolve(backendDir, 'src/config/databaseDiagnostics.ts'));

test('selection diagnostics report nested causes without identifiers or error messages', () => {
  const privateMarker = 'fixture-credential-do-not-output';
  const outer = {
    name: 'MongooseServerSelectionError',
    message: 'mongodb+srv://owner:' + privateMarker + '@private.example/database',
    reason: { servers: new Map([
      ['private.example:27017', { error: { name: 'MongoNetworkError', cause: {
        name: 'Error', code: 'ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR', message: privateMarker,
      } } }],
      ['other.example:27017', { error: { name: 'MongoServerError', code: 18 } }],
      ['third.example:27017', { error: { name: privateMarker, code: privateMarker } }],
    ]) },
  };
  const diagnostics = describeMongoError(outer);
  assert.ok(diagnostics.some(x => x.category === 'server-selection'));
  assert.ok(diagnostics.some(x => x.category === 'tls' && x.code === 'ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR'));
  assert.ok(diagnostics.some(x => x.category === 'authentication' && x.code === 18));
  assert.doesNotMatch(JSON.stringify(diagnostics), /fixture-credential|\.example|mongodb/);
});

test('URI diagnostics distinguish missing, valid schemes and pasted shell quotes', () => {
  assert.deepEqual(describeDatabaseSetting(undefined), { scheme: 'missing', wrappedInQuotes: false });
  assert.deepEqual(describeDatabaseSetting(' mongodb+srv://private.example '), { scheme: 'srv', wrappedInQuotes: false });
  assert.deepEqual(describeDatabaseSetting('"mongodb+srv://private.example"'), { scheme: 'invalid', wrappedInQuotes: true });
});

test('aggregate causes and cyclic error graphs are bounded', () => {
  const outer = { name: 'AggregateError', errors: [{ name: 'Error', code: 'ENOTFOUND' }, { name: 'MongoServerError', code: 13 }] };
  outer.cause = outer;
  assert.deepEqual(describeMongoError(outer).map(x => x.category), ['unknown', 'dns', 'authorization']);
});

test('SRV normalization preserves database and TLS options while escaping an ambiguous authority', () => {
  const { prepareMongoUri } = require(resolve(backendDir, 'src/config/mongoUri.ts'));
  const raw = 'mongodb+srv://fixture:pass@word@cluster.example.com/database?authSource=admin&tls=true';
  const canonical = 'mongodb+srv://fixture:pass%40word@cluster.example.com/database?authSource=admin&tls=true';
  assert.equal(prepareMongoUri(raw), canonical);
  assert.equal(prepareMongoUri(canonical), canonical);
  assert.equal(prepareMongoUri('mongodb://localhost:27017/database'), 'mongodb://localhost:27017/database');
});
