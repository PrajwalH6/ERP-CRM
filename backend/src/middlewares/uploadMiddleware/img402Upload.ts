const multer = require('multer');
const fileFilter = require('./utils/LocalfileFilter');

import type { Request, Response, NextFunction } from 'express';

const IMG402_ENDPOINT = 'https://img402.dev/api/free';
const MAX_SIZE_BYTES = 1 * 1024 * 1024; // 1MB

const isSupportedImage = (bytes: Buffer, mime: string) => {
  switch (mime) {
    case 'image/png':
      return bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
    case 'image/jpeg':
      return bytes.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'));
    case 'image/gif':
      return ['GIF87a', 'GIF89a'].includes(bytes.toString('ascii', 0, 6));
    case 'image/webp':
      return bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
    default:
      return false;
  }
};

const img402Upload = ({ fileType = 'image', fieldName = 'settingValue' } = {}) => {
  const upload = multer({
    storage: multer.memoryStorage(),
    fileFilter: fileFilter(fileType),
    limits: { fileSize: MAX_SIZE_BYTES },
  }).single('file');

  return (req: Request, res: Response, next: NextFunction) => {
    upload(req, res, async (err: unknown) => {
      if (err) {
        return next(err as unknown as Error);
      }
      const file = (req as { file?: { buffer: Buffer; mimetype: string; originalname: string } }).file;
      if (!file) {
        return res.status(400).json({
          success: false,
          result: null,
          message: 'No file provided',
        });
      }
      if (!isSupportedImage(file.buffer, file.mimetype)) {
        return res.status(415).json({ success: false, result: null, message: 'Upload a PNG, JPEG, GIF, or WebP image.' });
      }
      try {
        const formData = new FormData();
        const blob = new Blob([file.buffer as any], { type: file.mimetype });
        formData.append('file', blob, file.originalname);

        const response = await fetch(IMG402_ENDPOINT, {
          method: 'POST',
          body: formData,
          signal: AbortSignal.timeout(12000),
        });

        const data: unknown = await response.json();
        const dataMsg = data as { message?: string; error?: string; url?: string };
        if (!response.ok || !dataMsg || !dataMsg.url) {
          return res.status(502).json({
            success: false,
            result: null,
            message: 'Image storage is unavailable.',
          });
        }

        req.body = req.body || {};
        req.body[fieldName] = dataMsg.url;
        return next();
      } catch (error: unknown) {
        return next(error as unknown as Error);
      }
    });
  };
};

module.exports = img402Upload;

export {};
