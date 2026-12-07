const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

import type { Request, Response, NextFunction } from 'express';

const deny = (res: Response) =>
  res.status(401).json({
    success: false,
    result: null,
    message: 'Invalid or expired session',
    jwtExpired: true,
  });

const isValidAuthToken = async (
  req: Request,
  res: Response,
  next: NextFunction,
  { userModel, jwtSecret = 'JWT_SECRET' }: { userModel: string; jwtSecret?: string }
) => {
  const token = /^Bearer (\S+)$/i.exec(req.get('Authorization') || '')?.[1];
  if (!token) return deny(res);

  let id: unknown;
  try {
    id = jwt.verify(token, process.env[jwtSecret], { algorithms: ['HS256'] }).id;
  } catch {
    return deny(res);
  }
  if (typeof id !== 'string' || !mongoose.isObjectIdOrHexString(id)) return deny(res);

  try {
    const [user, password] = await Promise.all([
      mongoose.model(userModel).findOne({ _id: id, removed: false, enabled: true }),
      mongoose.model(userModel + 'Password').findOne({ user: id, removed: false }),
    ]);
    if (!user || !password?.loggedSessions.includes(token)) return deny(res);
    (req as unknown as Record<string, unknown>)[userModel.toLowerCase()] = user;
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = isValidAuthToken;
export {};
