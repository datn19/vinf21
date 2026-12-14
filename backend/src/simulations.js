import mongoose from 'mongoose';
import { accessories } from '../../data/accessories.js';
import { Vehicle, Showroom } from './models.js';
import { reject, summary } from './catalog.js';
import { dayEnd, saveRequest, verified } from './booking.js';
import { exact, requestId } from './library.js';
import { accountLimit } from './limits.js';

function model(collection, fields) {
  const schema = new mongoose.Schema(
    {
      userUid: { type: String, required: true },
      status: {
        type: String,
        required: true,
        enum: ['pending', 'cancelled'],
        default: 'pending',
      },
      vehicleSnapshot: { type: mongoose.Schema.Types.Mixed, required: true },
      ...fields,
    },
    { timestamps: true, versionKey: false },
  );
  return mongoose.model(
    collection,
    schema
      .index({ userUid: 1, createdAt: -1 })
      .index(
        { userUid: 1, requestKey: 1 },
        { unique: true, partialFilterExpression: { status: 'pending' } },
      ),
    collection,
  );
}
export const ServiceBooking = model('service_bookings', {
  requestKey: { type: String, required: true },
  vehicleId: { type: String, required: true },
  scheduledAt: { type: Date, required: true },
});
export const AccessoryOrder = model('accessory_orders', {
  requestKey: { type: String, required: true },
  priceSnapshot: {
    amount: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger,
    },
    currency: { type: String, required: true, enum: ['VND'] },
  },
});

const catalog = new Map(accessories.map((x) => [x.id, x]));
const validKey = (x) => typeof x === 'string' && /^[\w.-]{1,100}$/.test(x);
function services(place, type, id) {
  if (!place?.province || !place.types?.includes(type + '_service_center'))
    return [];
  const codes = new Set();
  for (const item of place.verifiedServices || []) {
    if (
      item.type === type &&
      item.source &&
      item.verifiedAt &&
      (!item.vehicleIds || item.vehicleIds.includes(id)) &&
      ['maintenance', 'repair', 'battery-check'].includes(item.service)
    )
      codes.add(item.service);
  }
  if (
    type === 'car' &&
    place.verification === 'vinfast_booking_or_sales' &&
    place.service_id &&
    place.sources?.some((s) =>
      s.startsWith(
        'https://shop.vinfastauto.com/vn_vi/dat-lich-dich-vu-bao-duong',
      ),
    )
  )
    codes.add('maintenance');
  return [...codes];
}
async function vehicle(id) {
  if (!validKey(id)) reject();
  const row = await Vehicle.findOne({ id }).lean();
  if (!row || row.historical) reject(404);
  const result = summary(row);
  if (!['car', 'scooter'].includes(result.type)) reject();
  return result;
}
export function accessoryQuote(items) {
  if (!Array.isArray(items) || !items.length || items.length > 20) reject();
  const used = new Set();
  return items
    .map((item) => {
      if (
        !exact(item, ['id', 'quantity']) ||
        !validKey(item.id) ||
        used.has(item.id) ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 10
      )
        reject();
      used.add(item.id);
      const product = catalog.get(item.id);
      if (!Number.isSafeInteger(product?.price) || product.price <= 0) reject();
      return {
        id: product.id,
        name: product.name,
        image: product.image,
        unitPrice: product.price,
        quantity: item.quantity,
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}
export function mountSimulations(app, auth, db) {
  app.get('/api/service-locations/:id', db, async (req, res) => {
    const v = await vehicle(req.params.id);
    const rows = await Showroom.find(
      { types: v.type + '_service_center' },
      'id name address province types verifiedServices verification service_id sources',
    )
      .limit(1000)
      .lean();
    res.json(
      rows
        .map((p) => ({
          id: p.id,
          name: p.name,
          province: p.province,
          address: p.address,
          services: services(p, v.type, v.id),
        }))
        .filter((p) => p.services.length),
    );
  });
  app.post(
    '/api/service-bookings',
    auth,
    verified,
    db,
    accountLimit('service-bookings', 6, 600000),
    async (req, res) => {
      const b = req.body;
      if (
        !exact(b, [
          'requestId',
          'vehicleId',
          'showroomId',
          'province',
          'service',
          'date',
        ]) ||
        !requestId(b.requestId) ||
        !validKey(b.showroomId) ||
        typeof b.date !== 'string'
      )
        reject();
      const [v, place] = await Promise.all([
        vehicle(b.vehicleId),
        Showroom.findOne({ id: b.showroomId }).lean(),
      ]);
      if (
        typeof b.province !== 'string' ||
        b.province !== place?.province ||
        !services(place, v.type, v.id).includes(b.service)
      )
        reject();
      const scheduledAt = dayEnd(b.date);
      res.json(
        await saveRequest(
          ServiceBooking,
          req,
          {
            requestKey: [v.id, place.id, b.service, b.date].join(':'),
            vehicleId: v.id,
            scheduledAt,
            vehicleSnapshot: {
              name: v.name,
              showroom: place.name,
              showroomId: place.id,
              province: place.province,
              address: place.address,
              service: b.service,
              date: b.date,
            },
          },
          'service-bookings',
        ),
      );
    },
  );
  app.post(
    '/api/accessory-orders',
    auth,
    verified,
    db,
    accountLimit('accessory-orders', 6, 600000),
    async (req, res) => {
      const b = req.body;
      if (!exact(b, ['requestId', 'items']) || !requestId(b.requestId))
        reject();
      const items = accessoryQuote(b.items);
      res.json(
        await saveRequest(
          AccessoryOrder,
          req,
          {
            requestKey: items.map((x) => x.id + '=' + x.quantity).join(':'),
            vehicleSnapshot: { items },
            priceSnapshot: {
              amount: items.reduce(
                (sum, x) => sum + x.unitPrice * x.quantity,
                0,
              ),
              currency: 'VND',
            },
          },
          'accessory-orders',
        ),
      );
    },
  );
}
