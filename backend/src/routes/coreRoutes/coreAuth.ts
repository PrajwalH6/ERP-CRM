const express = require('express');

const router = express.Router();

const { catchErrors } = require('@/handlers/errorHandlers');
const adminAuth = require('@/controllers/coreControllers/adminAuth');
const setup = require('@/controllers/coreControllers/setup');
const { requireDatabase } = require('@/config/database');

const rateLimit = require('express-rate-limit');
const setupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

const credentialsLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

router.route('/setup/status').get(catchErrors(setup.setupStatus));
router.route('/setup').post(setupLimiter, (req: import('express').Request, res: import('express').Response, next: import('express').NextFunction) => {
  if (process.env.NODE_ENV === 'production') return res.status(404).json({ success: false, message: 'Setup is unavailable' });
  return next();
}, catchErrors(setup.runSetup));

router.use(requireDatabase);

router.route('/login').post(credentialsLimiter, catchErrors(adminAuth.login));

router.route('/forgetpassword').post(credentialsLimiter, catchErrors(adminAuth.forgetPassword));
router.route('/resetpassword').post(credentialsLimiter, catchErrors(adminAuth.resetPassword));

router.route('/logout').post(adminAuth.isValidAuthToken, catchErrors(adminAuth.logout));

module.exports = router;

export {};
