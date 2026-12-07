const path = require('node:path');
const dotenv = require('dotenv');

const backendRoot = path.resolve(__dirname, '..', '..');
let databaseSource = Object.hasOwn(process.env, 'DATABASE') ? 'process environment' : 'unset';
for (const file of ['.env.local', '.env']) {
  dotenv.config({ path: path.join(backendRoot, file) });
  if (databaseSource === 'unset' && Object.hasOwn(process.env, 'DATABASE')) databaseSource = file;
}

export { databaseSource };
