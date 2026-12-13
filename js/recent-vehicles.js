import { ids, change } from './member.js';
import { products } from '../data/products.js';
import { VehicleIdStore } from './vehicle-id-store.js';

class RecentVehicles extends VehicleIdStore {
  constructor() {
    super('vinfast-recent-vehicles');
  }

  normalize(values) {
    return super.normalize(values).slice(0, 10);
  }

  read() {
    return ids('history', { read: () => super.read() });
  }
  record(id) {
    const p = products.find((p) => p.id === id || p.detailPath === id);
    if (p) change('history', this, p.id);
  }
  clear() {
    change('history', this);
  }
}

export const recentVehicles = new RecentVehicles();
