require('./registerAliases');
const mongoose = require('mongoose');
const { globSync } = require('glob');
const path = require('path');

require('./config/environment');

const { isConfigured, connectDatabase } = require('./config/database');

if (!process.env.JWT_SECRET) {
  console.error('🚫 JWT_SECRET is not set. Logins will fail until it is configured.');
}

mongoose.connection.on('error', () => console.error('MongoDB connection error.'));

let stopping = false;
let retry: NodeJS.Timeout | undefined;
let connecting: Promise<void> | undefined;

function connectOnStartup() {
  connecting = connectDatabase().catch((error: unknown) => {
    if (stopping) return;
    const name = error instanceof Error ? error.name : 'Error';
    console.error('MongoDB startup connection failed (' + name + '). Retrying in 5 seconds.');
    retry = setTimeout(connectOnStartup, 5000);
    retry.unref();
  });
}

// Discovery must work from both `src/` (dev) and `dist/` (built), and from any
// working directory. Prefer `.ts` over `.js` when both exist during migration.
const modelFilesByBasename = new Map();
const modelFiles = globSync('**/*.{js,ts}', {
  cwd: path.join(__dirname, 'models'),
  absolute: true,
  ignore: ['utils/**'],
});

for (const filePath of modelFiles) {
  const basename = path.basename(filePath, path.extname(filePath));
  const previous = modelFilesByBasename.get(basename);
  if (!previous || (!previous.endsWith('.ts') && filePath.endsWith('.ts'))) {
    modelFilesByBasename.set(basename, filePath);
  }
}

for (const filePath of modelFilesByBasename.values()) {
  require(filePath);
}

// Start our app!
const app = require('./app');
app.set('port', Number(process.env.PORT || 8888));
const server = app.listen(app.get('port'), () => {
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : app.get('port');
  console.log(`Express running → On PORT : ${port}`);
});

if (isConfigured()) connectOnStartup();

async function shutdown() {
  if (stopping) return;
  stopping = true;
  clearTimeout(retry);
  const forceClose = setTimeout(() => server.closeAllConnections(), 8000);
  forceClose.unref();
  try {
    await new Promise<void>((resolve, reject) =>
      server.close((error?: Error) => error ? reject(error) : resolve())
    );
  } finally {
    clearTimeout(forceClose);
    await connecting;
    await mongoose.disconnect();
  }
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void shutdown().catch(() => {
    console.error('Backend graceful shutdown failed.');
    process.exitCode = 1;
  }));
}

module.exports = { server, shutdown };
export {};
