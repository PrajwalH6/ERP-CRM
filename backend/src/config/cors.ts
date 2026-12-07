const localOrigins = ['http://localhost:3000', 'http://127.0.0.1:3000'];

function configuredOrigin(value: string) {
  const text = value.trim().replace(/^(['"])(.*)\1$/, '$2').trim();
  if (!/^https?:\/\/[^/?#\\\s@%]+\/*$/i.test(text) || text.includes('*')) return undefined;
  try {
    const url = new URL(text);
    if (url.username || url.password || !/^\/*$/.test(url.pathname)) return undefined;
    return url.origin;
  } catch {
    return undefined;
  }
}

export function getCorsConfiguration(env: NodeJS.ProcessEnv) {
  const explicit = env.CORS_ORIGINS?.trim();
  const production = env.NODE_ENV === 'production';
  const frontend = production ? env.APP_FRONTEND_URL?.trim() : undefined;
  const source = explicit ? 'CORS_ORIGINS' : frontend ? 'APP_FRONTEND_URL' : production ? 'none' : 'development defaults';
  const values = explicit ? explicit.split(',') : frontend ? [frontend] : production ? [] : localOrigins;
  const origins = values.map(configuredOrigin).filter((origin): origin is string => origin !== undefined);
  return { origins: [...new Set(origins)], source, rejectedCount: values.length - origins.length };
}
