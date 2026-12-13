import '../src/env.js';
import mongoose from 'mongoose';
import { connectDatabase } from '../src/db.js';
import { collectionValidators } from '../src/models.js';

try {
  await connectDatabase();
  const db = mongoose.connection.db;
  const metadata = await db.listCollections({ name: 'users' }).next();
  const validator = metadata?.options?.validator;
  const schema = validator?.$jsonSchema;
  const indexes = await db.collection('users').indexes();
  if (
    !schema?.properties?.firebaseUid ||
    !indexes.some(
      (index) =>
        index.unique &&
        !index.sparse &&
        !index.partialFilterExpression &&
        Object.keys(index.key).length === 1 &&
        index.key.firebaseUid === 1,
    )
  ) {
    throw new Error('Expected users validator and unique UID index.');
  }

  await db.command({
    collMod: 'users',
    validator: {
      ...validator,
      $jsonSchema: {
        ...schema,
        properties: {
          ...schema.properties,
          lastLoginAt:
            collectionValidators.users.$jsonSchema.properties.lastLoginAt,
        },
      },
    },
  });
  console.log('Users validator updated. Unique Firebase UID index verified.');
} catch (error) {
  console.error('Users validator migration failed.', error.code ?? error.name);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
