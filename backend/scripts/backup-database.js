import '../src/env.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGzip } from 'node:zlib';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import mongoose from 'mongoose';
import { EJSON } from 'bson';
import { connectDatabase } from '../src/db.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
);
const collectionNames = [
  'users',
  'vehicles',
  'showrooms',
  'charging_stations',
  'favorites',
  'view_history',
  'test_drives',
  'orders',
  'saved_comparisons',
  'saved_estimates',
  'service_bookings',
  'accessory_orders',
];

try {
  await connectDatabase();
  const db = mongoose.connection.db;
  await db.command({ ping: 1 });
  const existing = new Set(
    (await db.listCollections({}, { nameOnly: true }).toArray()).map(
      (entry) => entry.name,
    ),
  );
  const snapshot = {
    database: process.env.DB_NAME || 'vinf21',
    capturedAt: new Date().toISOString(),
    collections: {},
  };
  for (const name of collectionNames) {
    if (!existing.has(name)) continue;
    snapshot.collections[name] = await db.collection(name).find({}).toArray();
  }
  const directory = path.join(projectRoot, 'backups', 'mongodb');
  await fs.mkdir(directory, { recursive: true });
  const filename = `vinf21-before-model-review-${new Date().toISOString().replaceAll(':', '-')}.ejson.gz`;
  await pipeline(
    Readable.from([EJSON.stringify(snapshot)]),
    createGzip({ level: 9 }),
    await fs
      .open(path.join(directory, filename), 'w')
      .then((file) => file.createWriteStream()),
  );
  process.stdout.write(`Logical backup created: backups/mongodb/${filename}\n`);
  for (const [name, rows] of Object.entries(snapshot.collections)) {
    process.stdout.write(`${name}: ${rows.length} documents backed up.\n`);
  }
} catch (error) {
  process.stderr.write(
    `Logical backup failed (${error.name || 'Error'}). No migration was run.\n`,
  );
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
