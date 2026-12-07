const buildSearchFields = require('./buildSearchFields');
import type { Request, Response } from 'express';

const paginatedList = async (Model: any, req: Request, res: Response) => {
  const page = Math.max(1, Math.min(10000, parseInt(String(req.query.page ?? '1'), 10) || 1));
  const limit = Math.max(1, Math.min(100, parseInt(String(req.query.items ?? '10'), 10) || 10));
  const skip = page * limit - limit;

  const requestedSort = req.query.sortBy;
  const sortBy = typeof requestedSort === 'string' && Model.schema.path(requestedSort) ? requestedSort : 'enabled';
  const sortValue = req.query.sortValue === '1' ? 1 : -1;
  const filter = req.query.filter as string | undefined;
  const equal = req.query.equal;

  const fields = buildSearchFields(Model, req.query);
  if (!fields) return res.status(400).json({ success: false, result: [], message: 'Invalid search' });

  // Build filter condition safely: reject MongoDB operators in values
  let filterCondition = {};
  if (filter && equal !== undefined) {
    if (typeof filter !== 'string' || filter === 'removed' || !Model.schema.path(filter) || typeof equal !== 'string') {
      return res.status(400).json({
        success: false,
        result: [],
        message: 'Invalid filter value',
      });
    }
    filterCondition = { [filter as string]: equal };
  }

  //  Query the database for a list of all results
  const resultsPromise = Model.find({
    removed: false,
    ...filterCondition,
    ...fields,
  })
    .skip(skip)
    .limit(limit)
    .sort({ [sortBy]: sortValue })
    .populate()
    .exec();

  // Counting the total documents
  const countPromise = Model.countDocuments({
    removed: false,
    ...filterCondition,
    ...fields,
  });
  // Resolving both promises
  const [result, count] = await Promise.all([resultsPromise, countPromise]);

  // Calculating total pages
  const pages = Math.ceil(count / limit);

  // Getting Pagination Object
  const pagination = { page, pages, count };
  if (count > 0) {
    return res.status(200).json({
      success: true,
      result,
      pagination,
      message: 'Successfully found all documents',
    });
  } else {
    return res.status(203).json({
      success: true,
      result: [],
      pagination,
      message: 'Collection is Empty',
    });
  }
};

module.exports = paginatedList;

export {};
