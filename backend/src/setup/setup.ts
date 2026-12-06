require('../config/environment');

const mongoose = require('mongoose');

require('../registerAliases');
const { install, SetupError } = require('./installer');

const errorFor = (error: unknown) => {
  const err = error as { name?: string; message?: string };
  if (!error) return 'Unknown error.';
  if (err.name === 'MongoServerSelectionError') {
    return 'Cannot connect to MongoDB. Make sure MongoDB is running and your DATABASE url in backend/.env is correct.';
  }
  if (err.message && err.message.includes('ECONNREFUSED')) {
    return 'Connection refused. Make sure MongoDB is running and reachable at the configured DATABASE url.';
  }
  if (err.message && err.message.includes('Invalid DATABASE')) {
    return 'Invalid DATABASE url. Use mongodb:// or mongodb+srv://.';
  }
  return err.message || 'Unexpected error.';
};

async function setupApp() {
  if (!process.env.DATABASE) {
    console.error(
      '🚫 DATABASE is not set. Add it to backend/.env or the server environment, then run npm run setup again.',
    );
    process.exit(1);
  }

  try {
    await mongoose.connect(String(process.env.DATABASE), { serverSelectionTimeoutMS: 10000 });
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
      (error as object) instanceof SetupError ? (error as { message?: string }).message : errorFor(error)
    );
    process.exit(1);
  }
}

setupApp();

export {};
