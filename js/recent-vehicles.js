import { VehicleIdStore } from './vehicle-id-store.js';

class RecentVehicles extends VehicleIdStore {
  constructor() {
    super('vinfast-recent-vehicles');
  }

  normalize(values) {
    return super.normalize(values).slice(0, 10);
  }

  record(id) {
    this.write([id, ...this.read().filter((previous) => previous !== id)]);
  }

  clear() {
    this.write([]);
  }
}

export const recentVehicles = new RecentVehicles();
