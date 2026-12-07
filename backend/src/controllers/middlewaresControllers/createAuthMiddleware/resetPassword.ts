const { randomBytes, createHash } = require('node:crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Joi = require('joi');
const mongoose = require('mongoose');

import type { Request, Response } from 'express';

const schema = Joi.object({
  password: Joi.string().min(12).required(),
  userId: Joi.string().hex().length(24).required(),
  resetToken: Joi.string().hex().length(64).required(),
});

const resetPassword = async (req: Request, res: Response, { userModel }: { userModel: string }) => {
  const { error, value } = schema.validate(req.body ?? {});
  if (error || Buffer.byteLength(value.password, 'utf8') > 60) {
    return res.status(409).json({ success: false, result: null, message: 'Invalid reset request.' });
  }

  const { password, userId, resetToken } = value;
  const deny = () => res.status(403).json({ success: false, result: null, message: 'Invalid or expired reset link.' });
  const user = await mongoose.model(userModel).findOne({ _id: userId, removed: false, enabled: true });
  if (!user) return deny();

  const salt = randomBytes(9).toString('base64url');
  const hashedPassword = await bcrypt.hash(salt + password, 10);
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '24h', jwtid: randomBytes(16).toString('hex') });
  const update = await mongoose.model(userModel + 'Password').updateOne(
    {
      user: userId,
      removed: false,
      resetToken: createHash('sha256').update(resetToken).digest('hex'),
      resetTokenExpires: { $gt: new Date() },
    },
    {
      $set: { password: hashedPassword, salt, loggedSessions: [token], emailVerified: true },
      $unset: { resetToken: '', resetTokenExpires: '' },
    }
  );
  if (!update.modifiedCount) return deny();

  return res.json({
    success: true,
    result: { _id: user._id, name: user.name, surname: user.surname, role: user.role, email: user.email, photo: user.photo, token, maxAge: null },
    message: 'Password reset successfully',
  });
};

module.exports = resetPassword;
export {};
