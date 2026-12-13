import '../src/env.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import mongoose from 'mongoose';
import { EJSON } from 'bson';
import { connectDatabase } from '../src/db.js';
import { ensureApplicationSchema } from '../src/models.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
);
const backupArg = process.argv.find((arg) => arg.startsWith('--backup='));
if (!backupArg) {
  process.stderr.write(
    'Pass the pre-migration backup path. No changes made.\n',
  );
  process.exitCode = 1;
} else {
  try {
    const backupPath = path.resolve(projectRoot, backupArg.slice(9));
    const snapshot = EJSON.parse(
      gunzipSync(await fs.readFile(backupPath)).toString('utf8'),
    );
    if (snapshot.database !== (process.env.DB_NAME || 'vinf21')) {
      throw new Error('Backup database name does not match.');
    }

    await connectDatabase();
    const db = mongoose.connection.db;
    const names = Object.keys(snapshot.collections || {});
    for (const name of names) {
      const current = await db.collection(name).countDocuments();
      if (current !== snapshot.collections[name].length) {
        throw new Error('Database counts changed since the backup.');
      }
    }

    const now = new Date();
    for (const name of ['vehicles', 'showrooms', 'charging_stations']) {
      const collection = db.collection(name);
      const result = await collection.updateMany(
        { createdAt: { $exists: false } },
        { $set: { createdAt: now, updatedAt: now } },
      );
      process.stdout.write(
        `${name}: timestamp backfill ${result.modifiedCount}.\n`,
      );
    }
    for (const name of ['showrooms', 'charging_stations']) {
      const result = await db.collection(name).updateMany(
        {
          latitude: { $type: 'number', $gte: -90, $lte: 90 },
          longitude: { $type: 'number', $gte: -180, $lte: 180 },
          location: { $exists: false },
        },
        [
          {
            $set: {
              location: {
                type: 'Point',
                coordinates: ['$longitude', '$latitude'],
              },
            },
          },
        ],
      );
      process.stdout.write(
        `${name}: GeoJSON locations added ${result.modifiedCount}.\n`,
      );
    }

    await ensureApplicationSchema(db);
    process.stdout.write('Collection validators and schema indexes applied.\n');
  } catch (error) {
    process.stderr.write(
      `Schema migration stopped (${error.name || 'Error'}). Check the backup and inspect database state before retrying.\n`,
    );
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
