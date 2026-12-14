import { createHash } from 'node:crypto';
import mongoose from 'mongoose';

const buckets = new Map();
export function limit(scope, max, period = 60000) {
  return (req, res, next) => {
    const now = Date.now(),
      key = scope + ':' + (req.firebaseUser?.uid || req.ip);
    if (buckets.size >= 10000) {
      for (const [id, b] of buckets) if (b.end <= now) buckets.delete(id);
      if (buckets.size >= 10000 && !buckets.has(key))
        return res.sendStatus(429);
    }
    let b = buckets.get(key);
    if (!b || b.end <= now) {
      b = { count: 0, end: now + period };
      buckets.set(key, b);
    }
    if (++b.count > max)
      return res
        .set('Retry-After', String(Math.ceil((b.end - now) / 1000)))
        .status(429)
        .json({ error: 'Rate limited' });
    next();
  };
}

export async function takeQuota(
  scope,
  subject,
  max,
  period,
  now = Date.now(),
  collection = mongoose.connection.db.collection('request_limits'),
) {
  const end = (Math.floor(now / period) + 1) * period;
  const _id = createHash('sha256')
    .update(JSON.stringify([scope, subject, end]))
    .digest('hex');
  const update = { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(end) } };
  let row;
  try {
    row = await collection.findOneAndUpdate({ _id }, update, {
      upsert: true,
      returnDocument: 'after',
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    row = await collection.findOneAndUpdate({ _id }, update, { returnDocument: 'after' });
  }
  return {
    allowed: !!row && row.count <= max,
    retryAfter: Math.ceil((end - now) / 1000),
  };
}

export function accountLimit(scope, max, period = 60000) {
  return async (req, res, next) => {
    const { allowed, retryAfter } = await takeQuota(scope, req.firebaseUser.uid, max, period);
    if (allowed) return next();
    return res.set('Retry-After', String(retryAfter)).status(429).json({ error: 'Rate limited' });
  };
}

export async function mailQuota(uid, event) {
  const minute = 60_000;
  for (const [scope, subject, max, period] of [
    ['mail:' + event, uid, 1, minute],
    ['mail-user', uid, 16, 1440 * minute],
    ['mail-global', 'gmail', 100, 1440 * minute],
  ]) {
    if (!(await takeQuota(scope, subject, max, period)).allowed) return false;
  }
  return true;
}
