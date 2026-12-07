const names = new Set([
  'Error', 'TypeError', 'AggregateError', 'MongoAPIError', 'MongoParseError',
  'MongoInvalidArgumentError', 'MongoServerError', 'MongoServerSelectionError',
  'MongooseServerSelectionError', 'MongoNetworkError', 'MongoNetworkTimeoutError',
  'MongoOperationTimeoutError', 'MongoCompatibilityError', 'MongoSystemError',
]);
const categories: Record<string, string> = {
  ERR_INVALID_URL: 'configuration',
  ENOTFOUND: 'dns', ENODATA: 'dns', EAI_AGAIN: 'dns', ESERVFAIL: 'dns', EREFUSED: 'dns',
  ETIMEOUT: 'network', ETIMEDOUT: 'network', ECONNRESET: 'network', ECONNREFUSED: 'network',
  EHOSTUNREACH: 'network', ENETUNREACH: 'network', EPIPE: 'network',
  ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR: 'tls', ERR_SSL_SSLV3_ALERT_HANDSHAKE_FAILURE: 'tls',
  ERR_SSL_TLSV1_ALERT_PROTOCOL_VERSION: 'tls', ERR_SSL_WRONG_VERSION_NUMBER: 'tls',
  ERR_TLS_CERT_ALTNAME_INVALID: 'certificate', CERT_HAS_EXPIRED: 'certificate',
  CERT_NOT_YET_VALID: 'certificate', UNABLE_TO_VERIFY_LEAF_SIGNATURE: 'certificate',
  UNABLE_TO_GET_ISSUER_CERT_LOCALLY: 'certificate', SELF_SIGNED_CERT_IN_CHAIN: 'certificate',
  DEPTH_ZERO_SELF_SIGNED_CERT: 'certificate',
  '18': 'authentication', '13': 'authorization',
};

type Diagnostic = { type: string; code?: string | number; category: string };
type DriverError = {
  name?: unknown;
  code?: unknown;
  message?: unknown;
  cause?: unknown;
  syscall?: unknown;
  errors?: unknown;
  reason?: { servers?: Map<unknown, { error?: unknown }> };
};

export function describeMongoError(error: unknown): Diagnostic[] {
  const pending = [error];
  const seen = new Set<unknown>();
  const diagnostics = new Map<string, Diagnostic>();
  while (pending.length && seen.size < 64) {
    const value = pending.shift();
    if (!value || typeof value !== 'object' || seen.has(value)) continue;
    seen.add(value);
    const current = value as DriverError;
    const type = typeof current.name === 'string' && names.has(current.name) ? current.name : 'UnknownError';
    const code = current.code;
    const knownCategory = (typeof code === 'string' || typeof code === 'number') && Object.hasOwn(categories, code)
      ? categories[code]
      : undefined;
    // Inspect a few known driver phrases for classification only. Never emit the message.
    const message = typeof current.message === 'string' ? current.message : '';
    const authentication = /bad auth|authentication failed|unable to authenticate/i.test(message);
    const dnsLookup = current.syscall === 'querySrv' || current.syscall === 'queryTxt' || current.syscall === 'getaddrinfo';
    const category = dnsLookup ? 'dns' : knownCategory ?? (
      authentication ? 'authentication' :
      type === 'MongoParseError' || type === 'MongoInvalidArgumentError' || /invalid database uri/i.test(message)
        ? 'configuration' :
      type.endsWith('ServerSelectionError') ? 'server-selection' :
      type.includes('Network') ? 'network' : 'unknown'
    );
    const detail: Diagnostic = { type, category };
    if ((typeof code === 'string' || typeof code === 'number') && (knownCategory || typeof code === 'number' && Number.isSafeInteger(code))) {
      detail.code = code;
    }
    diagnostics.set(JSON.stringify(detail), detail);
    pending.push(current.cause);
    if (Array.isArray(current.errors)) pending.push(...current.errors.slice(0, 16));
    if (current.reason?.servers instanceof Map) {
      for (const server of current.reason.servers.values()) {
        pending.push(server.error);
        if (pending.length >= 32) break;
      }
    }
  }
  return [...diagnostics.values()].slice(0, 12);
}

export function describeDatabaseSetting(value: string | undefined) {
  const uri = value?.trim() || '';
  const scheme = uri.startsWith('mongodb+srv://') ? 'srv' :
    uri.startsWith('mongodb://') ? 'standard' : uri ? 'invalid' : 'missing';
  return { scheme, wrappedInQuotes: /^["']|["']$/.test(uri) };
}
