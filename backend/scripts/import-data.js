import '../src/env.js';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import mongoose from 'mongoose';
import { connectDatabase } from '../src/db.js';
import {
  ChargingStation,
  Showroom,
  Vehicle,
  ensureApplicationSchema,
} from '../src/models.js';

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
);
const json = (file) =>
  import(pathToFileURL(path.join(root, file)).href, {
    with: { type: 'json' },
  }).then((module) => module.default);

function showroomRecords(data) {
  return data.locations;
}

async function upsertMany(collection, records, getId) {
  let inserted = 0;
  const now = new Date();
  for (let start = 0; start < records.length; start += 500) {
    const batch = records.slice(start, start + 500);
    const operations = batch.map((record) => {
      const id = getId(record);
      return {
        updateOne: {
          filter: { id },
          update: {
            $set: { ...record, updatedAt: now },
            $setOnInsert: { createdAt: now },
          },
          upsert: true,
        },
      };
    });
    const result = await collection.bulkWrite(operations, { ordered: false });
    inserted += result.upsertedCount;
  }
  return {
    processed: records.length,
    inserted,
    updated: records.length - inserted,
  };
}

async function importData() {
  const [specModule, extendedModule, showroomData, stationIndex] =
    await Promise.all([
      import(pathToFileURL(path.join(root, 'data/vehicle-specifications.js'))),
      import(pathToFileURL(path.join(root, 'data/extended-products.js'))),
      json('data/locator/showrooms.json'),
      json('data/locator/station-index.json'),
    ]);

  const vehiclesById = new Map(
    specModule.vehicleSpecifications.map((vehicle) => [
      vehicle.id,
      { ...vehicle, sourceDataset: 'vehicleSpecifications' },
    ]),
  );
  for (const vehicle of extendedModule.extendedProducts) {
    const prior = vehiclesById.get(vehicle.id);
    vehiclesById.set(
      vehicle.id,
      prior
        ? {
            ...vehicle,
            ...prior,
            sourceDataset: 'vehicleSpecifications+extendedProducts',
          }
        : { ...vehicle, sourceDataset: 'extendedProducts' },
    );
  }
  const vehicles = [...vehiclesById.values()];
  const showrooms = showroomRecords(showroomData).map((record) => ({
    ...record,
    ...(Number.isFinite(record.latitude) &&
    Number.isFinite(record.longitude) &&
    Math.abs(record.latitude) <= 90 &&
    Math.abs(record.longitude) <= 180
      ? {
          location: {
            type: 'Point',
            coordinates: [record.longitude, record.latitude],
          },
        }
      : {}),
  }));
  const stations = (
    await Promise.all(
      stationIndex.provinces.map(async (_province, index) => {
        const shard = await json('data/locator/stations-' + index + '.json');
        return shard.stations.map((record) => ({
          ...record,
          ...(Number.isFinite(record.latitude) &&
          Number.isFinite(record.longitude) &&
          Math.abs(record.latitude) <= 90 &&
          Math.abs(record.longitude) <= 180
            ? {
                location: {
                  type: 'Point',
                  coordinates: [record.longitude, record.latitude],
                },
              }
            : {}),
        }));
      }),
    )
  ).flat();

  const counts = {
    vehicles: new Set(vehicles.map((row) => row.id)).size,
    showrooms: new Set(showrooms.map((row) => row.id)).size,
    charging_stations: new Set(stations.map((row) => row.id)).size,
  };
  for (const [name, records] of Object.entries({
    vehicles,
    showrooms,
    charging_stations: stations,
  })) {
    if (records.some((row) => !row.id) || counts[name] !== records.length) {
      throw new Error(`Source data has missing or duplicate IDs in ${name}.`);
    }
  }
  if (process.argv.includes('--dry-run')) {
    for (const [name, count] of Object.entries(counts)) {
      process.stdout.write(
        `${name}: ${count} ready; dry run, no database changes.\n`,
      );
    }
    return counts;
  }

  await connectDatabase();
  await ensureApplicationSchema();
  const results = {
    vehicles: await upsertMany(Vehicle.collection, vehicles, (row) => row.id),
    showrooms: await upsertMany(
      Showroom.collection,
      showrooms,
      (row) => row.id,
    ),
    charging_stations: await upsertMany(
      ChargingStation.collection,
      stations,
      (row) => row.id,
    ),
  };
  for (const [name, result] of Object.entries(results)) {
    process.stdout.write(
      `${name}: ${result.processed} processed, ${result.inserted} inserted, ${result.updated} updated.\n`,
    );
  }
  return results;
}

const direct =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (direct) {
  importData()
    .catch((error) => {
      process.stderr.write(
        `Import failed (${error.name || 'Error'}). Check source data and database connectivity.\n`,
      );
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}

export { importData, upsertMany };
