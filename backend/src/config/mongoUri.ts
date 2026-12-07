import mongoose from 'mongoose';

export function prepareMongoUri(input: string) {
  const uri = input.trim();
  if (!uri.startsWith('mongodb+srv://')) return uri;

  const parsed = new URL(uri);
  const { MongoClient } = mongoose.mongo;
  if (new MongoClient(uri).options.srvHost?.toLowerCase() === parsed.hostname.toLowerCase()) return uri;

  // The driver can interpret raw delimiters in userinfo as part of the SRV
  // host. Canonicalize the authority only and preserve the database and options.
  const authority = /^mongodb\+srv:\/\/[^/?#]+/;
  const canonicalAuthority = parsed.href.match(authority)?.[0];
  const normalized = canonicalAuthority ? uri.replace(authority, () => canonicalAuthority) : uri;
  if (normalized !== uri && new MongoClient(normalized).options.srvHost?.toLowerCase() === parsed.hostname.toLowerCase()) {
    return normalized;
  }
  throw new mongoose.mongo.MongoParseError('Invalid DATABASE URI: SRV hostname mismatch.');
}
