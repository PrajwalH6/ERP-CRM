import type { Request, Response } from 'express';

const summary = async (Model: any, req: Request, res: Response) => {
  const { filter, equal } = req.query;
  if (filter !== undefined && (typeof filter !== 'string' || !Model.schema.path(filter) || typeof equal !== 'string')) {
    return res.status(400).json({ success: false, result: null, message: 'Invalid summary filter' });
  }

  const active = { removed: false };
  const filtered = {
    ...active,
    ...(typeof filter === 'string' ? { [filter]: equal } : {}),
  };
  const [countFilter, countAllDocs] = await Promise.all([
    Model.countDocuments(filtered).exec(),
    Model.countDocuments(active).exec(),
  ]);

  return res.status(200).json({
    success: true,
    result: { countFilter, countAllDocs },
    message: 'Successfully counted documents',
  });
};

module.exports = summary;

export {};
