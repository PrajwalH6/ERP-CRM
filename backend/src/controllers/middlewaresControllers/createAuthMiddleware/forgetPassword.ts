const { randomBytes, createHash } = require('node:crypto');
const mongoose = require('mongoose');
const Joi = require('joi');
const sendMail = require('./sendMail');

import type { Request, Response } from 'express';

const forgetPassword = async (req: Request, res: Response, { userModel }: { userModel: string }) => {
  const { error, value: email } = Joi.string().email().validate(req.body?.email ?? '');
  if (error) return res.status(409).json({ success: false, result: null, message: 'Invalid email.' });

  const origin = process.env.APP_FRONTEND_URL || (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3000');
  if (!process.env.RESEND_API || !process.env.RESEND_FROM || !origin) {
    return res.status(503).json({ success: false, result: null, message: 'Password recovery is unavailable.' });
  }

  const base = new URL(origin);
  if (process.env.NODE_ENV === 'production' && base.protocol !== 'https:') {
    return res.status(503).json({ success: false, result: null, message: 'Password recovery is unavailable.' });
  }

  const user = await mongoose.model(userModel).findOne({ email, removed: false, enabled: true });
  if (user) {
    const resetToken = randomBytes(32).toString('hex');
    const resetTokenHash = createHash('sha256').update(resetToken).digest('hex');
    const passwords = mongoose.model(userModel + 'Password');
    const result = await passwords.updateOne(
      { user: user._id, removed: false },
      { $set: { resetToken: resetTokenHash, resetTokenExpires: new Date(Date.now() + 30 * 60 * 1000) } }
    );
    if (result.matchedCount) {
      try {
        await sendMail({
          email,
          name: user.name,
          link: new URL('/resetpassword/' + user._id + '/' + resetToken, base).href,
          idurar_app_email: process.env.RESEND_FROM,
          subject: 'Reset your password',
        });
      } catch {
        await passwords.updateOne(
          { user: user._id, resetToken: resetTokenHash },
          { $unset: { resetToken: '', resetTokenExpires: '' } }
        );
      }
    }
  }
  return res.json({ success: true, result: null, message: 'If an account exists, a reset link will be sent.' });
};

module.exports = forgetPassword;
export {};
