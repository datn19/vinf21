import mongoose from 'mongoose';
import { Vehicle } from './models.js';
import { metadata, reject } from './catalog.js';
import { accountLimit } from './limits.js';
import { products } from '../../data/products.js';

const options = { timestamps: true, versionKey: false };
const name = { type: String, required: true, maxlength: 80 };
const userUid = { type: String, required: true };
const selection = new mongoose.Schema(
  { modelId: name, variantId: name },
  { _id: false },
);
const saved = (fields, collection) =>
  mongoose.model(
    collection,
    new mongoose.Schema({ userUid, name, ...fields }, options).index({
      userUid: 1,
      updatedAt: -1,
    }),
    collection,
  );
export const Comparison = saved(
  { vehicles: { type: [selection], required: true } },
  'saved_comparisons',
);
export const Estimate = saved(
  {
    tool: name,
    inputs: { type: Map, of: String, required: true },
    totals: { type: Map, of: Number, required: true },
    currency: name,
    calculatedAt: { type: Date, required: true },
  },
  'saved_estimates',
);

const estimates = {
  installment: ['principal', 'totalInterest', 'total', 'includingDownPayment'],
  'on-road-cost': ['registration', 'total'],
  'operating-cost': ['electricTotal', 'petrolTotal', 'difference'],
};
export function exact(value, keys) {
  return (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.keys(value).length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key))
  );
}
export const objectId = (id) =>
  typeof id === 'string' && /^[a-f0-9]{24}$/.test(id);
export const requestId = (id) =>
  typeof id === 'string' &&
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(
    id,
  );
async function comparison(body) {
  if (
    !exact(body, ['name', 'vehicles']) ||
    !Array.isArray(body.vehicles) ||
    body.vehicles.length < 2 ||
    body.vehicles.length > 4
  )
    reject();
  const choices = body.vehicles;
  if (
    choices.some(
      (x) =>
        !exact(x, ['modelId', 'variantId']) ||
        !['modelId', 'variantId'].every(
          (k) => typeof x[k] === 'string' && /^[\w-]{1,80}$/.test(x[k]),
        ),
    )
  )
    reject();
  const ids = choices.map(
    (x) => products.find((p) => p.id === x.modelId)?.detailPath || x.modelId,
  );
  if (choices.some((x) => !products.some((p) => p.id === x.modelId))) reject();
  const records = await Vehicle.find(
    { id: { $in: ids } },
    'id variants.id',
  ).lean();
  const kinds = ids.map((id) => metadata.get(id)?.type === 'scooter');
  if (
    kinds.some((k) => k !== kinds[0]) ||
    new Set(choices.map((x, i) => ids[i] + ':' + x.variantId)).size !==
      choices.length ||
    choices.some(
      (x, i) =>
        !records
          .find((p) => p.id === ids[i])
          ?.variants.some((v) => v.id === x.variantId),
    )
  )
    reject();
  return { vehicles: choices };
}
function estimate(body) {
  if (
    !exact(body, ['name', 'tool', 'inputs', 'totals', 'calculatedAt']) ||
    !Object.hasOwn(estimates, body.tool) ||
    !exact(body.totals, estimates[body.tool])
  )
    reject();
  if (
    Object.values(body.totals).some(
      (x) => !Number.isFinite(x) || Math.abs(x) > 1e15,
    )
  )
    reject();
  const inputs = body.inputs;
  if (
    !inputs ||
    typeof inputs !== 'object' ||
    Array.isArray(inputs) ||
    Object.keys(inputs).length > 45 ||
    Object.entries(inputs).some(
      ([k, v]) =>
        !/^([a-z][a-zA-Z0-9]{0,39})$/.test(k) ||
        ['constructor', 'prototype'].includes(k) ||
        typeof v !== 'string' ||
        v.length > 120,
    )
  )
    reject();
  const date =
    typeof body.calculatedAt === 'string' && new Date(body.calculatedAt);
  if (!date || !Number.isFinite(+date) || +date > Date.now() + 300000) reject();
  return {
    tool: body.tool,
    inputs,
    totals: body.totals,
    currency: 'VND',
    calculatedAt: date,
  };
}
export function mountLibrary(app, auth, db) {
  for (const [path, Model, validate] of [
    ['saved-comparisons', Comparison, comparison],
    ['saved-estimates', Estimate, estimate],
  ]) {
    const base = '/api/' + path;
    const filter = (req) => ({
      userUid: req.firebaseUser.uid,
      ...(req.params.id ? { _id: req.params.id } : {}),
    });
    const id = (req, _res, next) => {
      if (!objectId(req.params.id)) reject(404);
      next();
    };
    app.get(base, auth, db, async (req, res) =>
      res.json(
        await Model.find(filter(req), '-userUid')
          .sort({ updatedAt: -1, _id: -1 })
          .limit(100)
          .lean(),
      ),
    );
    app.get(base + '/:id', auth, id, db, async (req, res) => {
      const row = await Model.findOne(filter(req), '-userUid').lean();
      if (!row) reject(404);
      res.json(row);
    });
    const write = async (req, res) => {
      const name = typeof req.body?.name === 'string' && req.body.name.trim();
      if (!name || name.length > 80) reject();
      const fields = { name, ...(await validate(req.body)) };
      if (req.params.id) {
        const row = await Model.findOneAndUpdate(
          filter(req),
          { $set: fields },
          {
            returnDocument: 'after',
            runValidators: true,
            projection: '-userUid',
          },
        ).lean();
        if (!row) reject(404);
        return res.json(row);
      }
      if ((await Model.countDocuments(filter(req))) >= 100) reject(409);
      const row = await Model.create({ ...fields, ...filter(req) });
      return res.status(201).json({ _id: row.id, name: row.name });
    };
    app.post(base, auth, db, accountLimit(path, 30), write);
    app.put(base + '/:id', auth, id, db, accountLimit(path, 30), write);
    app.delete(base + '/:id', auth, id, db, async (req, res) => {
      if (!(await Model.deleteOne(filter(req))).deletedCount) reject(404);
      res.json({ ok: true });
    });
  }
}
