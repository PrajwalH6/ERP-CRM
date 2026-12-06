require('./registerAliases');
const mongoose = require('mongoose');
const { globSync } = require('glob');
const path = require('path');

// Make sure we are running node 7.6+
const [major, minor] = process.versions.node.split('.').map(parseFloat);
if (major < 20) {
  console.log('Please upgrade your node.js version at least 20 or greater. 👌\n ');
  process.exit();
}

require('./config/environment');

const { isConfigured, connectDatabase } = require('./config/database');

if (!process.env.JWT_SECRET) {
  console.error('🚫 JWT_SECRET is not set. Logins will fail until it is configured.');
}

mongoose.connection.on('error', () => console.error('MongoDB connection error.'));

if (isConfigured()) {
  const connectOnStartup = async () => {
    try {
      await connectDatabase();
    } catch {
      console.error('Could not connect to MongoDB. Retrying in 10 seconds.');
      setTimeout(connectOnStartup, 10000).unref();
    }
  };
  void connectOnStartup();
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

export {};
