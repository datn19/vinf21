import '../src/env.js';
import mongoose from 'mongoose';
import { connectDatabase } from '../src/db.js';
import { Comparison, Estimate } from '../src/library.js';
import { AccessoryOrder, ServiceBooking } from '../src/simulations.js';

const bsonType = (type, fields = {}) => ({ bsonType: type, ...fields });
const string = bsonType('string', { minLength: 1 });
const named = bsonType('string', { minLength: 1, maxLength: 80 });
const object = bsonType('object');
const date = bsonType('date');
const amounts = bsonType(['int', 'long', 'double', 'decimal'], { minimum: 0 });
const common = {
  _id: bsonType('objectId'),
  userUid: string,
  createdAt: date,
  updatedAt: date,
};
const order = {
  requestKey: string,
  status: { enum: ['pending', 'cancelled'] },
  vehicleSnapshot: object,
};
const definitions = [
  [
    Comparison,
    {
      name: named,
      vehicles: bsonType('array', {
        minItems: 2,
        maxItems: 4,
        items: bsonType('object', {
          required: ['modelId', 'variantId'],
          additionalProperties: false,
          properties: { modelId: named, variantId: named },
        }),
      }),
    },
  ],
  [
    Estimate,
    {
      name: named,
      tool: { enum: ['installment', 'on-road-cost', 'operating-cost'] },
      inputs: object,
      totals: object,
      calculatedAt: date,
      currency: { enum: ['VND'] },
    },
  ],
  [ServiceBooking, { ...order, vehicleId: string, scheduledAt: date }],
  [
    AccessoryOrder,
    {
      ...order,
      priceSnapshot: bsonType('object', {
        required: ['amount', 'currency'],
        additionalProperties: false,
        properties: { amount: amounts, currency: { enum: ['VND'] } },
      }),
    },
  ],
];
try {
  if (!process.argv.includes('--backup-completed'))
    throw Error('Backup confirmation flag missing');
  await connectDatabase();
  const db = mongoose.connection.db;
  for (const [model, fields] of definitions) {
    const name = model.collection.collectionName;
    const properties = { ...common, ...fields };
    const validator = {
      $jsonSchema: {
        bsonType: 'object',
        required: Object.keys(properties),
        additionalProperties: false,
        properties,
      },
    };
    const options = {
      validator,
      validationLevel: 'strict',
      validationAction: 'error',
    };
    const current = await db.listCollections({ name }).next();
    if (current) {
      if (await db.collection(name).countDocuments({ $nor: [validator] }))
        throw Error('Existing documents do not match');
      await db.command({ collMod: name, ...options });
    } else await db.createCollection(name, options);
    await model.createIndexes();
    console.log(name + ' schema and indexes ready');
  }
} catch (error) {
  console.error('Final workflow migration failed', error.code || error.name);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
