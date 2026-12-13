import '../src/env.js';
import mongoose from 'mongoose';
import { connectDatabase } from '../src/db.js';
import {
  collectionValidators,
  ViewHistory,
  TestDrive,
  Order,
} from '../src/models.js';
try {
  await connectDatabase();
  const db = mongoose.connection.db;
  const existing = (await db.listCollections({ name: 'users' }).next())?.options
    ?.validator;
  if (!existing?.$jsonSchema?.properties?.firebaseUid) throw Error();
  for (const M of [ViewHistory, TestDrive, Order]) await M.createIndexes();
  const properties = existing.$jsonSchema.properties;
  properties.preferences =
    collectionValidators.users.$jsonSchema.properties.preferences;
  await db.command({ collMod: 'users', validator: existing });
  console.log('Workflow indexes and optional preferences ready.');
} catch (e) {
  console.error('Update failed', e.code || e.name);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
