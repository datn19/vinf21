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
