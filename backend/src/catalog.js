import { Vehicle, Showroom, ChargingStation } from './models.js';
import { products } from '../../data/products.js';
export const metadata = new Map(
  products.map((p) => [
    p.detailPath || p.id,
    {
      productId: p.id,
      segment: p.segment,
      type:
        p.id === 'ebus'
          ? 'bus'
          : p.id === 'drgnfly'
            ? 'bicycle'
            : p.group === 'scooter'
              ? 'scooter'
              : 'car',
    },
  ]),
);
export function reject(httpStatus = 400) {
  throw Object.assign(Error(), { httpStatus });
}
function num(s, min, max, integer = false) {
  if (
    !/^-?\d+(\.\d+)?$/.test(s) ||
    +s < min ||
    +s > max ||
    (integer && !Number.isInteger(+s))
  )
    reject();
  return +s;
}
export function summary(x) {
  const variants = x.variants.map(({ id, name, price, image }) => ({
    id,
    name,
    price,
    image,
  }));
  const prices = variants.map((v) => v.price).filter(Number.isFinite);
  return {
    id: x.id,
    name: x.name,
    ...metadata.get(x.id),
    variants,
    price: prices.length ? Math.min(...prices) : null,
  };
}
export function mountCatalog(app, db) {
  for (const [path, M] of [
    ['vehicles', Vehicle],
    ['showrooms', Showroom],
    ['charging-stations', ChargingStation],
  ]) {
    const car = M === Vehicle,
      route = '/api/' + path;
    const cleanQuery = (req) => {
      const query = { ...req.query };
      // Vercel's catch-all rewrite forwards the matched path as ?path=...
      if (process.env.VERCEL === '1') delete query.path;
      return query;
    };
    app.get(route + '/:id', db, async (req, res) => {
      const id = req.params.id;
      if (!/^[\w.-]{1,100}$/.test(id) || Object.keys(cleanQuery(req)).length)
        reject();
      const item = await M.findOne({ id }, '-_id -__v').lean();
      if (!item) reject(404);
      res.json(car ? { ...item, ...metadata.get(id) } : item);
    });
    app.get(route, db, async (req, res) => {
      const q = cleanQuery(req);
      const keys = [
        'page',
        'limit',
        'sort',
        'q',
        'type',
        ...(car
          ? ['segment', 'minPrice', 'maxPrice']
          : ['province', 'ward', 'lat', 'lng', 'radius']),
      ];
      for (const [key, v] of Object.entries(q))
        if (
          !keys.includes(key) ||
          typeof v !== 'string' ||
          !v.trim() ||
          v.length > 100 ||
          /[\x00-\x1f]/.test(v)
        )
          reject();
      const page = num(q.page ?? '1', 1, 10000, true),
        limit = num(q.limit ?? '50', 1, 100, true),
        skip = (page - 1) * limit;
      const near = q.lat !== undefined || q.lng !== undefined;
      const sort = q.sort ?? (near ? 'distance' : 'id');
      if (
        ![
          'id',
          'name',
          '-name',
          ...(car ? ['price', '-price'] : near ? ['distance'] : []),
        ].includes(sort) ||
        (!near && q.radius)
      )
        reject();
      const query = {};
      if (q.q)
        query.$or = (car ? ['name', 'id'] : ['name', 'address', 'id']).map(
          (k) => ({
            [k]: new RegExp(q.q.replace(/[^\p{L}\p{N} ]/gu, '\\$&'), 'i'),
          }),
        );
      const reply = (items, total) => res.json({ items, total, page, limit });
      if (car) {
        const min = num(q.minPrice ?? '0', 0, 1e12, true),
          max = num(q.maxPrice ?? '1000000000000', min, 1e12, true);
        const rows = (
          await Vehicle.find(
            query,
            'id name variants.id variants.name variants.price variants.image',
          )
            .limit(500)
            .lean()
        )
          .map(summary)
          .filter(
            (v) =>
              (!q.type || v.type === q.type) &&
              (!q.segment || v.segment === q.segment) &&
              (!(q.minPrice || q.maxPrice) ||
                v.variants.some(
                  (x) =>
                    Number.isFinite(x.price) &&
                    x.price >= min &&
                    x.price <= max,
                )),
          );
        const k = sort.replace('-', '');
        rows.sort((a, b) =>
          a[k] == null || b[k] == null
            ? Number(b[k] != null) - Number(a[k] != null)
            : (sort.startsWith('-') ? -1 : 1) *
                (k === 'price'
                  ? a.price - b.price
                  : String(a[k]).localeCompare(String(b[k]), 'vi')) ||
              a.id.localeCompare(b.id),
        );
        return reply(rows.slice(skip, skip + limit), rows.length);
      }
      if (q.province) query.province = q.province;
      if (q.ward) query.ward = q.ward;
      if (q.type) query[M === Showroom ? 'types' : 'charging_types'] = q.type;
      const pipeline = near
        ? [
            {
              $geoNear: {
                key: 'location',
                near: {
                  type: 'Point',
                  coordinates: [num(q.lng, -180, 180), num(q.lat, -90, 90)],
                },
                distanceField: 'distanceMeters',
                spherical: true,
                query,
                ...(q.radius ? { maxDistance: num(q.radius, 1, 2000000) } : {}),
              },
            },
          ]
        : [{ $match: query }];
      const order =
        sort === 'distance'
          ? { distanceMeters: 1, id: 1 }
          : sort === 'id'
            ? { id: 1 }
            : { name: sort === 'name' ? 1 : -1, id: 1 };
      const [result] = await M.aggregate([
        ...pipeline,
        { $project: { _id: 0, __v: 0, source_records: 0, port_groups: 0 } },
        {
          $facet: {
            items: [{ $sort: order }, { $skip: skip }, { $limit: limit }],
            count: [{ $count: 'n' }],
          },
        },
      ]).option({ maxTimeMS: 6000 });
      reply(result.items, result.count[0]?.n || 0);
    });
  }
}
