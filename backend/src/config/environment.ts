const path = require('node:path');
const dotenv = require('dotenv');

const backendRoot = path.resolve(__dirname, '..', '..');
for (const file of ['.env.local', '.env']) {
  dotenv.config({ path: path.join(backendRoot, file) });
}

export {};
