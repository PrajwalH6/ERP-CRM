const buildSearchFields = require('./buildSearchFields');
import type { Request, Response } from 'express';

const search = async (Model: any, req: Request, res: Response) => {
  const fields = buildSearchFields(Model, req.query, 'name');
  if (!fields) return res.status(400).json({ success: false, result: [], message: 'Invalid search' });

  let results = await Model.find({
    ...fields,
  })

    .where('removed', false)
    .limit(20)
    .exec();

  if (results.length >= 1) {
    return res.status(200).json({
      success: true,
      result: results,
      message: 'Successfully found all documents',
    });
  } else {
    return res
      .status(202)
      .json({
        success: false,
        result: [],
        message: 'No document found by this request',
      })
      .end();
  }
};

module.exports = search;

export {};
