import type { Request, Response, NextFunction } from 'express';

const catchErrors = (handler: (req: Request, res: Response, next: NextFunction) => unknown) =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await handler(req, res, next);
    } catch (error) {
      next(error);
    }
  };

const notFound = (_req: Request, res: Response) =>
  res.status(404).json({ success: false, message: "Api url doesn't exist " });

const productionErrors = (error: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) return next(error);
  const err = error as { name?: string; code?: string; status?: number };
  if (err?.code === 'LIMIT_FILE_SIZE' || err?.status === 413) {
    return res.status(413).json({ success: false, result: null, message: 'Request is too large' });
  }
  if (err?.name === 'ValidationError' || err?.name === 'CastError' || err?.status === 400) {
    return res.status(400).json({ success: false, result: null, message: 'Invalid request' });
  }
  return res.status(500).json({ success: false, result: null, message: 'Internal server error' });
};

module.exports = { catchErrors, notFound, productionErrors };
export {};
