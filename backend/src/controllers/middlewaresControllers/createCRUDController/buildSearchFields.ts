import type { Request, Response } from 'express';
const escapeRegExp = require('lodash/escapeRegExp');

function buildSearchFields(Model: any, query: Request['query'], defaultFields = '') {
  const { q, fields = defaultFields } = query;
  if ((q !== undefined && typeof q !== 'string') || typeof fields !== 'string') return null;
  if (typeof q === 'string' && q.length > 128) return null;
  const paths = fields.split(',').map((field) => field.trim()).filter(Boolean);
  if (paths.length > 12 || paths.some((field) => !Model.schema.path(field))) return null;
  if (!paths.length || !q) return {};
  const literal = new RegExp(escapeRegExp(q), 'i');
  return { $or: paths.map((field) => ({ [field]: { $regex: literal } })) };
}

module.exports = buildSearchFields;
export {};
