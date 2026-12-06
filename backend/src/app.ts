const express = require('express');

const cors = require('cors');
const compression = require('compression');

const cookieParser = require('cookie-parser');

const coreAuthRouter = require('./routes/coreRoutes/coreAuth');
const coreApiRouter = require('./routes/coreRoutes/coreApi');
const coreDownloadRouter = require('./routes/coreRoutes/coreDownloadRouter');
const corePublicRouter = require('./routes/coreRoutes/corePublicRouter');
const adminAuth = require('./controllers/coreControllers/adminAuth');
const { requireDatabase, pingDatabase } = require('./config/database');

const errorHandlers = require('./handlers/errorHandlers');
const erpApiRouter = require('./routes/appRoutes/appApi');

const fileUpload = require('express-fileupload');
// create our Express app
const app = express();

const allowedOrigins = (process.env.CORS_ORIGINS || (process.env.NODE_ENV === 'production'
  ? ''
  : 'http://localhost:3000,http://127.0.0.1:3000'))
  .split(',')
  .map((origin: string) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(compression());

// // default options
// app.use(fileUpload());

// Here our API Routes

app.get('/health', async (_req: import('express').Request, res: import('express').Response) => {
  const ready = Boolean(process.env.JWT_SECRET) && (await pingDatabase());
  return res.set('Cache-Control', 'no-store').status(ready ? 200 : 503).json({ status: ready ? 'ready' : 'unavailable' });
});

app.use('/api', coreAuthRouter);
app.use('/api', requireDatabase, adminAuth.isValidAuthToken, coreApiRouter);
app.use('/api', requireDatabase, adminAuth.isValidAuthToken, erpApiRouter);
app.use('/download', requireDatabase, adminAuth.isValidAuthToken, coreDownloadRouter);
app.use('/public', corePublicRouter);

// If that above routes didnt work, we 404 them and forward to error handler
app.use(errorHandlers.notFound);

// production error handler
app.use(errorHandlers.productionErrors);

// done! we export it so we can start the site in start.js
module.exports = app;

export {};
