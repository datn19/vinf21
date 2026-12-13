import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const flexible = { strict: false, minimize: false, timestamps: true };
const workflow = {
  versionKey: false,
  strict: true,
  minimize: false,
  timestamps: true,
};
const sourceArray = { type: [Schema.Types.Mixed], default: undefined };
const geoPoint = {
  type: {
    type: String,
    enum: ['Point'],
    required: true,
    default: 'Point',
  },
  coordinates: {
    type: [Number],
    required: true,
    validate: {
      validator: (coordinates) =>
        coordinates.length === 2 &&
        coordinates.every(Number.isFinite) &&
        Math.abs(coordinates[0]) <= 180 &&
        Math.abs(coordinates[1]) <= 90,
      message: 'GeoJSON coordinates must be [longitude, latitude].',
    },
  },
};
const scalar = (bsonType) => ({ bsonType });
const timestampFields = {
  createdAt: scalar('date'),
  updatedAt: scalar('date'),
};
const catalogId = {
  id: { bsonType: 'string', minLength: 1 },
  name: { bsonType: 'string', minLength: 1 },
  ...timestampFields,
};
const locationFields = {
  latitude: {
    bsonType: ['double', 'int', 'long', 'null'],
    minimum: -90,
    maximum: 90,
  },
  longitude: {
    bsonType: ['double', 'int', 'long', 'null'],
    minimum: -180,
    maximum: 180,
  },
  location: {
    bsonType: 'object',
    required: ['type', 'coordinates'],
    properties: {
      type: { enum: ['Point'] },
      coordinates: {
        bsonType: 'array',
        minItems: 2,
        maxItems: 2,
        items: { bsonType: ['double', 'int', 'long'] },
      },
    },
  },
};

export const collectionValidators = {
  users: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['firebaseUid', 'createdAt', 'updatedAt'],
      properties: {
        _id: scalar('objectId'),
        firebaseUid: { bsonType: 'string', minLength: 1 },
        email: scalar(['string', 'null']),
        displayName: scalar(['string', 'null']),
        photoURL: scalar(['string', 'null']),
        emailVerified: scalar('bool'),
        lastLoginAt: scalar('date'),
        preferences: {
          bsonType: 'object',
          additionalProperties: false,
          properties: {
            language: { enum: ['vi', 'en', 'fr', 'de'] },
            theme: { enum: ['light', 'dark'] },
          },
        },
        ...timestampFields,
      },
      additionalProperties: false,
    },
  },
  vehicles: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['id', 'name', 'createdAt', 'updatedAt'],
      properties: { ...catalogId },
    },
  },
  showrooms: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['id', 'name', 'createdAt', 'updatedAt'],
      properties: {
        ...catalogId,
        province: scalar(['string', 'null']),
        ward: scalar(['string', 'null']),
        ...locationFields,
      },
    },
  },
  charging_stations: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['id', 'name', 'createdAt', 'updatedAt'],
      properties: {
        ...catalogId,
        province: scalar(['string', 'null']),
        ward: scalar(['string', 'null']),
        power_levels_kw: {
          bsonType: 'array',
          items: { bsonType: ['double', 'int', 'long'] },
        },
        total_charging_ports: {
          bsonType: ['double', 'int', 'long', 'null'],
          minimum: 0,
        },
        ...locationFields,
      },
    },
  },
  favorites: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['userUid', 'vehicleId', 'createdAt', 'updatedAt'],
      properties: {
        _id: scalar('objectId'),
        userUid: { bsonType: 'string', minLength: 1 },
        vehicleId: { bsonType: 'string', minLength: 1 },
        ...timestampFields,
      },
      additionalProperties: false,
    },
  },
  view_history: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['userUid', 'vehicleId', 'viewedAt', 'createdAt', 'updatedAt'],
      properties: {
        _id: scalar('objectId'),
        userUid: { bsonType: 'string', minLength: 1 },
        vehicleId: { bsonType: 'string', minLength: 1 },
        viewedAt: scalar('date'),
        ...timestampFields,
      },
      additionalProperties: false,
    },
  },
  test_drives: {
    $jsonSchema: {
      bsonType: 'object',
      required: [
        'userUid',
        'vehicleId',
        'vehicleSnapshot',
        'scheduledAt',
        'contact',
        'status',
        'createdAt',
        'updatedAt',
      ],
      properties: {
        _id: scalar('objectId'),
        userUid: { bsonType: 'string', minLength: 1 },
        vehicleId: { bsonType: 'string', minLength: 1 },
        vehicleSnapshot: { bsonType: 'object' },
        scheduledAt: scalar('date'),
        contact: {
          bsonType: 'object',
          required: ['name', 'phone'],
          properties: { name: scalar('string'), phone: scalar('string') },
          additionalProperties: false,
        },
        status: { enum: ['pending', 'confirmed', 'completed', 'cancelled'] },
        ...timestampFields,
      },
      additionalProperties: false,
    },
  },
  orders: {
    $jsonSchema: {
      bsonType: 'object',
      required: [
        'userUid',
        'vehicleId',
        'variantId',
        'vehicleSnapshot',
        'priceSnapshot',
        'status',
        'createdAt',
        'updatedAt',
      ],
      properties: {
        _id: scalar('objectId'),
        userUid: { bsonType: 'string', minLength: 1 },
        vehicleId: { bsonType: 'string', minLength: 1 },
        variantId: { bsonType: 'string', minLength: 1 },
        vehicleSnapshot: { bsonType: 'object' },
        priceSnapshot: {
          bsonType: 'object',
          required: ['amount', 'currency'],
          properties: {
            amount: { bsonType: ['int', 'long'], minimum: 0 },
            currency: { enum: ['VND'] },
          },
          additionalProperties: false,
        },
        status: {
          enum: [
            'pending',
            'confirmed',
            'paid',
            'cancelled',
            'fulfilled',
            'refunded',
          ],
        },
        ...timestampFields,
      },
      additionalProperties: false,
    },
  },
};

export const User = model(
  'User',
  new Schema(
    {
      firebaseUid: { type: String, required: true, unique: true, index: true },
      email: { type: String, index: true },
      displayName: String,
      photoURL: String,
      emailVerified: Boolean,
      lastLoginAt: Date,
      preferences: {
        language: { type: String, enum: ['vi', 'en', 'fr', 'de'] },
        theme: { type: String, enum: ['light', 'dark'] },
      },
    },
    { ...workflow, versionKey: false },
  ),
  'users',
);

export const Vehicle = model(
  'Vehicle',
  new Schema(
    {
      id: { type: String, required: true, unique: true, index: true },
      name: String,
      variants: [Schema.Types.Mixed],
      source: String,
      sources: sourceArray,
    },
    flexible,
  ),
  'vehicles',
);

export const Showroom = model(
  'Showroom',
  new Schema(
    {
      id: { type: String, required: true, unique: true, index: true },
      name: String,
      types: [String],
      province: { type: String, index: true },
      ward: String,
      latitude: Number,
      longitude: Number,
      location: geoPoint,
      sources: sourceArray,
      quality_flags: [String],
    },
    flexible,
  ),
  'showrooms',
);
Showroom.schema.index(
  { location: '2dsphere' },
  { name: 'showrooms_location_2dsphere' },
);

export const ChargingStation = model(
  'ChargingStation',
  new Schema(
    {
      id: { type: String, required: true, unique: true, index: true },
      station_code: { type: String, index: true },
      station_codes: [String],
      name: String,
      province: { type: String, index: true },
      ward: String,
      latitude: Number,
      longitude: Number,
      location: geoPoint,
      charging_types: [String],
      power_levels_kw: [Number],
      total_charging_ports: Number,
      port_groups: [Schema.Types.Mixed],
      sources: sourceArray,
      quality_flags: [String],
    },
    flexible,
  ),
  'charging_stations',
);
ChargingStation.schema.index(
  { location: '2dsphere' },
  { name: 'charging_stations_location_2dsphere' },
);

export const Favorite = model(
  'Favorite',
  new Schema(
    {
      userUid: { type: String, required: true, index: true },
      vehicleId: { type: String, required: true },
    },
    { ...workflow, collection: 'favorites' },
  ).index({ userUid: 1, vehicleId: 1 }, { unique: true }),
);

export const ViewHistory = model(
  'ViewHistory',
  new Schema(
    {
      userUid: { type: String, required: true, index: true },
      vehicleId: { type: String, required: true },
      viewedAt: { type: Date, default: Date.now, index: true },
    },
    { ...workflow, collection: 'view_history' },
  )
    .index({ userUid: 1, viewedAt: -1 })
    .index({ userUid: 1, vehicleId: 1 }, { unique: true }),
);

export const TestDrive = model(
  'TestDrive',
  new Schema(
    {
      userUid: { type: String, required: true, index: true },
      vehicleId: { type: String, required: true },
      vehicleSnapshot: { type: Schema.Types.Mixed, required: true },
      scheduledAt: { type: Date, required: true },
      contact: {
        name: { type: String, required: true },
        phone: { type: String, required: true },
      },
      status: {
        type: String,
        enum: ['pending', 'confirmed', 'completed', 'cancelled'],
        default: 'pending',
        index: true,
      },
    },
    {
      ...workflow,
      collection: 'test_drives',
      timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
    },
  ).index(
    {
      userUid: 1,
      vehicleId: 1,
      'vehicleSnapshot.variantId': 1,
      'vehicleSnapshot.showroomId': 1,
      scheduledAt: 1,
    },
    {
      name: 'unique_pending_drive',
      unique: true,
      partialFilterExpression: { status: 'pending' },
    },
  ),
  'test_drives',
);

export const Order = model(
  'Order',
  new Schema(
    {
      userUid: { type: String, required: true, index: true },
      vehicleId: { type: String, required: true },
      variantId: { type: String, required: true },
      vehicleSnapshot: { type: Schema.Types.Mixed, required: true },
      priceSnapshot: {
        amount: {
          type: Number,
          required: true,
          min: 0,
          validate: Number.isSafeInteger,
        },
        currency: {
          type: String,
          enum: ['VND'],
          required: true,
          default: 'VND',
        },
      },
      status: {
        type: String,
        enum: [
          'pending',
          'confirmed',
          'paid',
          'cancelled',
          'fulfilled',
          'refunded',
        ],
        default: 'pending',
        index: true,
      },
    },
    {
      ...workflow,
      collection: 'orders',
      timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
    },
  ).index(
    {
      userUid: 1,
      vehicleId: 1,
      variantId: 1,
      'vehicleSnapshot.showroomId': 1,
      'vehicleSnapshot.color': 1,
      'vehicleSnapshot.accessoryId': 1,
    },
    {
      name: 'unique_pending_order',
      unique: true,
      partialFilterExpression: { status: 'pending' },
    },
  ),
  'orders',
);

export const applicationModels = [
  User,
  Vehicle,
  Showroom,
  ChargingStation,
  Favorite,
  ViewHistory,
  TestDrive,
  Order,
];

export async function ensureApplicationSchema(db = mongoose.connection.db) {
  const existing = new Set(
    (await db.listCollections({}, { nameOnly: true }).toArray()).map(
      (item) => item.name,
    ),
  );
  for (const collection of applicationModels) {
    if (!existing.has(collection.collection.collectionName)) {
      await db.createCollection(collection.collection.collectionName);
    }
    if (collectionValidators[collection.collection.collectionName]) {
      await db.command({
        collMod: collection.collection.collectionName,
        validator: collectionValidators[collection.collection.collectionName],
        validationLevel: 'strict',
        validationAction: 'error',
      });
    }
    await collection.createIndexes();
  }
}
