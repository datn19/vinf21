import { accountLimit } from './limits.js';
import { AccessoryOrder, ServiceBooking } from './simulations.js';
import { present } from './reference.js';
import { notify } from './mail.js';
import { Favorite, ViewHistory, Vehicle, Order, TestDrive } from './models.js';
import { clientQuery, metadata, reject } from './catalog.js';
import { createHash } from 'node:crypto';
export const key = (...parts) =>
  createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 24);
export const owner = (req) => ({ userUid: req.firebaseUser.uid });
const validId = (id) => {
  if (!/^[a-f0-9]{24}$/.test(id)) reject();
};
export function mountMember(app, auth, db, sendCancellation = notify) {
  for (const [name, M] of [
    ['favorites', Favorite],
    ['history', ViewHistory],
  ]) {
    const path = '/api/' + name;
    app.get(path, auth, db, async (req, res) => {
      const rows = await M.find(owner(req))
        .sort(M === Favorite ? { createdAt: -1 } : { viewedAt: -1 })
        .lean();
      res.json(
        rows.map((x) => metadata.get(x.vehicleId)?.productId).filter(Boolean),
      );
    });
    app.put(path + '/:id', auth, db, async (req, res) => {
      const vehicleId = [...metadata].find(
        ([id, p]) => id === req.params.id || p.productId === req.params.id,
      )?.[0];
      if (!vehicleId || !(await Vehicle.exists({ id: vehicleId }))) reject(404);
      const filter = { ...owner(req), vehicleId };
      const update = {
        $setOnInsert: { _id: key(name, filter.userUid, vehicleId) },
        ...(M === ViewHistory ? { $currentDate: { viewedAt: true } } : {}),
      };
      try {
        await M.updateOne(filter, update, {
          upsert: true,
          setDefaultsOnInsert: false,
        });
      } catch (e) {
        if (e.code !== 11000 || !(await M.exists(filter))) throw e;
      }
      res.json({ ok: true });
    });
  }
  app.delete('/api/favorites/:id', auth, db, async (req, res) => {
    const vehicleId = [...metadata].find(
      ([id, p]) => id === req.params.id || p.productId === req.params.id,
    )?.[0];
    if (!vehicleId) reject();
    await Favorite.deleteOne({ ...owner(req), vehicleId });
    res.json({ ok: true });
  });
  app.delete('/api/history', auth, db, async (req, res) => {
    await ViewHistory.deleteMany(owner(req));
    res.json({ ok: true });
  });
  for (const [name, M] of [
    ['orders', Order],
    ['test-drives', TestDrive],
    ['service-bookings', ServiceBooking],
    ['accessory-orders', AccessoryOrder],
  ]) {
    const path = '/api/' + name;
    app.get(path, auth, db, async (req, res) => {
      const { page: pageParam = '1', ...extra } = clientQuery(req);
      if (
        Object.keys(extra).length ||
        typeof pageParam !== 'string' ||
        !/^\d+$/.test(pageParam)
      )
        reject();
      const page = Number(pageParam);
      if (!Number.isInteger(page) || page < 1 || page > 10000) reject();
      res.json(
        (
          await M.find(owner(req), '-userUid -contact')
            .sort({ createdAt: -1, _id: -1 })
            .skip((page - 1) * 50)
            .limit(50)
            .lean()
        ).map(present),
      );
    });
    app.get(path + '/:id', auth, db, async (req, res) => {
      validId(req.params.id);
      const item = await M.findOne(
        { ...owner(req), _id: req.params.id },
        '-userUid -contact',
      ).lean();
      if (!item) reject(404);
      res.json(present(item));
    });
    app.post(path + '/:id/cancel', auth, db, accountLimit(name + '-cancel', 12, 600000), async (req, res) => {
      validId(req.params.id);
      const owned = { ...owner(req), _id: req.params.id };
      const pending = {
        ...owned,
        status: 'pending',
        ...([TestDrive, ServiceBooking].includes(M)
          ? { scheduledAt: { $gte: new Date() } }
          : {}),
      };
      const deleted = M === Order || M === TestDrive;
      const item = await (deleted
        ? M.findOneAndDelete(pending)
        : M.findOneAndUpdate(
            pending,
            { $set: { status: 'cancelled' } },
            { returnDocument: 'after' },
          )).lean();
      if (!item) {
        if (!(await M.exists(owned))) reject(404);
        reject(409);
      }
      const status = 'cancelled';
      const mailStatus = await sendCancellation(req, name + '-cancel', { ...item, status });
      res.json({ status, mailStatus, ...(deleted ? { deleted: true } : {}) });
    });
  }
}
