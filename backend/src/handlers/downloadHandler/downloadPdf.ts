const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const mongoose = require('mongoose');
const { generatePdf } = require('@/controllers/pdfController');

import type { Request, Response } from 'express';

const pdfModels = new Map([
  ['invoice', 'Invoice'],
  ['quote', 'Quote'],
  ['payment', 'Payment'],
]);

const downloadPdf = async (req: Request, res: Response) => {
  const { directory, file } = req.params;
  const entity = String(directory);
  const modelName = pdfModels.get(entity);
  const id = String(file).match(/^[a-z]+-([a-f\d]{24})\.pdf$/i)?.[1];
  if (!modelName || !id || file !== entity + '-' + id + '.pdf') {
    return res.status(404).json({ success: false, message: 'PDF not found' });
  }

  const result = await mongoose.model(modelName).findOne({ _id: id, removed: false }).exec();
  if (!result) return res.status(404).json({ success: false, message: 'PDF not found' });

  const tempDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'idurar-pdf-'));
  try {
    const targetLocation = path.join(tempDirectory, String(file));
    await generatePdf(modelName, { targetLocation }, result);
    const pdf = await fs.readFile(targetLocation);
    return res.attachment(String(file)).set('Cache-Control', 'private, no-store').send(pdf);
  } finally {
    await fs.rm(tempDirectory, { recursive: true, force: true }).catch(() => {});
  }
};

module.exports = downloadPdf;

export {};
