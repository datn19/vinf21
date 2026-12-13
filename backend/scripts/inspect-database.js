import '../src/env.js';
import mongoose from 'mongoose';
import { connectDatabase } from '../src/db.js';

try {
  await connectDatabase();
  const db = mongoose.connection.db;
  await db.command({ ping: 1 });
  process.stdout.write('MongoDB ping: connected.\n');

  try {
    const result = await db.admin().listDatabases({ nameOnly: false });
    for (const entry of result.databases || []) {
      process.stdout.write(
        `database ${entry.name}: ${entry.sizeOnDisk} bytes; empty=${entry.empty}.\n`,
      );
    }
  } catch {
    process.stdout.write(
      'Database-wide listing is not permitted for this database user.\n',
    );
  }

  const collections = await db
    .listCollections({}, { nameOnly: true })
    .toArray();
  if (!collections.length)
    process.stdout.write('vinf21: no collections yet.\n');
  for (const { name } of collections) {
    const collection = db.collection(name);
    const count = await collection.countDocuments();
    const [stats, indexes, duplicates] = await Promise.all([
      db.command({ collStats: name }).catch(() => null),
      collection.indexes().catch(() => []),
      ['vehicles', 'showrooms', 'charging_stations'].includes(name)
        ? collection
            .aggregate([
              { $group: { _id: '$id', count: { $sum: 1 } } },
              { $match: { count: { $gt: 1 } } },
              { $limit: 5 },
            ])
            .toArray()
            .catch(() => null)
        : Promise.resolve(null),
    ]);
    process.stdout.write(
      `vinf21.${name}: ${count} documents; storage=${stats?.storageSize ?? 'unavailable'} bytes; indexes=${indexes.length}; duplicate IDs=${['vehicles', 'showrooms', 'charging_stations'].includes(name) ? (duplicates ? duplicates.length : 'not checked') : 'n/a'}.\n`,
    );
    for (const index of indexes) {
      process.stdout.write(
        `  index ${index.name}: ${JSON.stringify(index.key)}; unique=${Boolean(index.unique)}.\n`,
      );
    }
    const metadata = await db
      .listCollections({ name }, { nameOnly: false })
      .next();
    process.stdout.write(
      `  validator: ${metadata?.options?.validator ? 'configured' : 'none'}.\n`,
    );
    if (
      count &&
      [
        'users',
        'vehicles',
        'showrooms',
        'charging_stations',
        'favorites',
        'view_history',
        'test_drives',
        'orders',
      ].includes(name)
    ) {
      const sample = await collection.findOne({}, { projection: { _id: 0 } });
      if (sample) {
        const shape = Object.fromEntries(
          Object.entries(sample).map(([key, value]) => [
            key,
            Array.isArray(value)
              ? 'array'
              : value === null
                ? 'null'
                : value instanceof Date
                  ? 'date'
                  : typeof value,
          ]),
        );
        process.stdout.write(`  field types: ${JSON.stringify(shape)}.\n`);
      }
    }
    if (['showrooms', 'charging_stations'].includes(name)) {
      const [
        geoCount,
        missingCoordinateCount,
        nullLatitudeCount,
        nullLongitudeCount,
      ] = await Promise.all([
        collection.countDocuments({ 'location.type': 'Point' }),
        collection.countDocuments({
          $or: [
            { latitude: { $exists: false } },
            { longitude: { $exists: false } },
          ],
        }),
        collection.countDocuments({
          $and: [{ latitude: { $exists: true } }, { latitude: null }],
        }),
        collection.countDocuments({
          $and: [{ longitude: { $exists: true } }, { longitude: null }],
        }),
      ]);
      process.stdout.write(
        `  GeoJSON Points=${geoCount}; missing coordinate fields=${missingCoordinateCount}; null latitude=${nullLatitudeCount}; null longitude=${nullLongitudeCount}.\n`,
      );
    }
  }
} catch (error) {
  const details = error.reason?.servers
    ? [...error.reason.servers.values()]
        .map((server) => server.error)
        .find(Boolean)
    : error;
  const code = details?.code;
  const safeMessage = String(details?.message || '').toLowerCase();
  const category =
    code === 18 ||
    details?.codeName === 'AuthenticationFailed' ||
    /authentication failed|bad auth|auth failed/.test(safeMessage)
      ? 'authentication rejected'
      : /ip access|ip address|network access|not authorized|not authorised|not permitted/.test(
            safeMessage,
          )
        ? 'Atlas IP access list or database-user privileges'
        : code === 8000
          ? 'database-user access denied'
          : details?.name === 'MongoNetworkError' ||
              details?.name === 'MongoServerSelectionError'
            ? 'network, TLS, DNS, or Atlas IP access'
            : 'connection or permissions';
  process.stderr.write(
    `MongoDB inspection failed (${category}; code=${code ?? 'unavailable'}). Check the Atlas database username/password and percent-encode reserved characters in the password. No database changes were made.\n`,
  );
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
