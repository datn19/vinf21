import { isDeepStrictEqual } from 'node:util';
import { present } from './reference.js';
import scooterDirectory from '../../data/locator/showrooms-scooter.json' with { type: 'json' };
import { limit } from './limits.js';
import { notify } from './mail.js';
import { quote } from '../../js/order-pricing.js';
import { Vehicle, Showroom, TestDrive, Order } from './models.js';
import { reject, summary } from './catalog.js';
import { owner, key } from './member.js';
const scooterShops = new Map(
  scooterDirectory
    .filter(
      (p) =>
        p.category === 'Showroom xe máy điện' && p.id && p.province && p.name,
    )
    .map(({ id, name, province, address }) => [
      id,
      { id, name, province, address, types: ['scooter_showroom'] },
    ]),
);
function eligible(place, v, service) {
  if (!place.province || !place.types?.includes(v.type + '_showroom'))
    return false;
  // Directory entries can only represent an unverified simulated handover.
  return (
    service === 'test-drive' ||
    (v.type === 'scooter' && scooterShops.has(place.id)) ||
    hasEvidence(place, v, service)
  );
}
function hasEvidence(place, v, service) {
  if (!place.verifiedServices && service === 'test-drive') return false;
  if (
    service === 'pickup' &&
    v.type === 'car' &&
    place.verification === 'vinfast_booking_or_sales' &&
    place.sources?.some((url) =>
      url.includes('shop.vinfastauto.com/vn_vi/dat-coc-o-to'),
    )
  )
    return true;
  return (
    place.verifiedServices?.some(
      (x) =>
        x.service === service &&
        x.type === v.type &&
        x.source &&
        x.verifiedAt &&
        (!x.vehicleIds || x.vehicleIds.includes(v.id)),
    ) === true
  );
}
export function dayEnd(date) {
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) reject();
  const end = new Date(date + 'T23:59:59.999+07:00');
  if (!(end >= new Date()) || end.toISOString().slice(0, 10) !== date) reject();
  return end;
}
export async function selection(req, service, fields) {
  const b = req.body;
  const keys = [
    'vehicleId',
    'variantId',
    'showroomId',
    'province',
    'requestId',
    ...fields,
  ];
  if (
    !b ||
    Object.keys(b).length !== keys.length ||
    keys.some((k) => typeof b[k] !== 'string' || !b[k] || b[k].length > 120) ||
    !/^([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/.test(
      b.requestId,
    )
  )
    reject();
  const [model, place] = await Promise.all([
    Vehicle.findOne({ id: b.vehicleId }).lean(),
    scooterShops.has(b.showroomId)
      ? scooterShops.get(b.showroomId)
      : Showroom.findOne({ id: b.showroomId }).lean(),
  ]);
  if (!model || model.historical || !place || b.province !== place.province)
    reject();
  const v = summary(model),
    variant = v.variants.find((x) => x.id === b.variantId);
  if (
    !['car', 'scooter'].includes(v.type) ||
    !variant ||
    !eligible(place, v, service)
  )
    reject();
  return {
    v,
    variant,
    snapshot: {
      name: v.name,
      variant: variant.name,
      variantId: variant.id,
      showroom: place.name,
      showroomId: place.id,
      province: place.province,
      address: place.address,
      serviceVerified: hasEvidence(place, v, service),
    },
  };
}
export async function saveRequest(
  M,
  req,
  data,
  event = M === TestDrive ? 'test-drives' : 'orders',
) {
  const filter = {
    ...owner(req),
    _id: key(M.modelName, req.firebaseUser.uid, req.body.requestId),
  };
  let item, inserted;
  try {
    const result = await M.findOneAndUpdate(
      filter,
      { $setOnInsert: data },
      {
        upsert: true,
        returnDocument: 'after',
        runValidators: true,
        includeResultMetadata: true,
      },
    ).lean();
    item = result.value;
    inserted = !!result.lastErrorObject?.upserted;
  } catch (e) {
    if (e.code !== 11000) throw e;
    item = await M.findOne(filter).lean();
  }
  if (
    !item ||
    Object.entries(data.vehicleSnapshot).some(
      ([k, v]) => !isDeepStrictEqual(item.vehicleSnapshot[k], v),
    ) ||
    item.vehicleId !== data.vehicleId
  )
    reject(409);
  const { userUid, contact, ...safe } = item;
  const mailStatus = inserted ? await notify(req, event, item) : 'duplicate';
  return { ...present(safe), mailStatus };
}
export function verified(req, res, next) {
  if (req.firebaseUser.email_verified !== true || !req.firebaseUser.email)
    reject(403);
  next();
}
export function mountBooking(app, auth, db) {
  app.get('/api/locations/:service/:id', db, async (req, res) => {
    const { id, service } = req.params;
    if (
      !['test-drive', 'pickup'].includes(service) ||
      !/^[\w-]{1,80}$/.test(id)
    )
      reject();
    const model = await Vehicle.findOne({ id }).lean();
    if (!model) reject(404);
    const v = summary(model);
    const locations = await Showroom.find(
      { types: v.type + '_showroom' },
      'id name types address province verifiedServices sources verification',
    )
      .limit(1000)
      .lean();
    if (v.type === 'scooter')
      for (const p of scooterShops.values())
        if (!locations.some((x) => x.id === p.id)) locations.push(p);
    res.json(
      locations
        .filter((p) => eligible(p, v, service))
        .map((p) => ({
          id: p.id,
          name: p.name,
          province: p.province,
          address: p.address,
          serviceVerified: hasEvidence(p, v, service),
        })),
    );
  });
  app.post(
    '/api/orders',
    auth,
    verified,
    limit('orders', 6, 600000),
    db,
    async (req, res) => {
      const { v, variant, snapshot } = await selection(req, 'pickup', [
        'color',
        'accessory',
      ]);
      const costs = quote(v, req.body, snapshot.province);
      if (!costs || !Number.isSafeInteger(costs.total)) reject();
      const data = {
        vehicleId: v.id,
        variantId: variant.id,
        vehicleSnapshot: { ...snapshot, ...costs },
        priceSnapshot: { amount: costs.total, currency: 'VND' },
      };
      res.json(await saveRequest(Order, req, data));
    },
  );
  app.post(
    '/api/test-drives',
    auth,
    verified,
    limit('test-drives', 6, 600000),
    db,
    async (req, res) => {
      const { v, snapshot } = await selection(req, 'test-drive', [
        'date',
        'phone',
      ]);
      const { date, phone } = req.body;
      if (!/^(0|\+84)[35789]\d{8}$/.test(phone)) reject();
      const data = {
        vehicleId: v.id,
        scheduledAt: dayEnd(date),
        vehicleSnapshot: { ...snapshot, date },
        contact: {
          name: req.firebaseUser.name || req.firebaseUser.email,
          phone,
        },
      };
      res.json(await saveRequest(TestDrive, req, data));
    },
  );
}
