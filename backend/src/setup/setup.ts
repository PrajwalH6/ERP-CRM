require('../config/environment');

const mongoose = require('mongoose');

require('../registerAliases');
const { install, SetupError } = require('./installer');

const { connectDatabase } = require('../config/database');
const { describeMongoError } = require('../config/databaseDiagnostics');

async function setupApp() {
  if (!process.env.DATABASE) {
    console.error(
      '🚫 DATABASE is not set. Add it to backend/.env or the server environment, then run npm run setup again.',
    );
    process.exit(1);
  }

  try {
    await connectDatabase();
    const { SETUP_ADMIN_EMAIL: email, SETUP_ADMIN_PASSWORD: password } = process.env;
    const { isInstalled } = require('./installer');
    if (await isInstalled()) {
      console.log('Application is already installed.');
      await mongoose.disconnect();
      return;
    }
    if (!email || !password || password.length < 12 || Buffer.byteLength(password) > 72) {
      throw new SetupError('ADMIN_CREDENTIALS_REQUIRED', 'Set SETUP_ADMIN_EMAIL and a password of at least 12 characters and at most 72 bytes.');
    }
    await install({
      name: 'IDURAR',
      surname: 'Admin',
      email,
      password,
    });
    console.log('🥳 Setup completed : Success!');
    await mongoose.disconnect();
    process.exit(0);
  } catch (error: unknown) {
    console.error(
      '🚫 Setup failed:',
      (error as object) instanceof SetupError ? (error as { message?: string }).message : JSON.stringify(describeMongoError(error))
    );
    process.exit(1);
  }
}

setupApp();

export {};
