// Lớp cha chia sẻ cách đọc, kiểm tra và ghi danh sách ID xe.
export class VehicleIdStore {
  constructor(key) {
    this.key = key;
    this.memory = [];
    this.memoryOnly = false;
  }

  read() {
    if (this.memoryOnly) return [...this.memory];
    let raw;
    try {
      raw = localStorage.getItem(this.key);
    } catch {
      this.memoryOnly = true;
      return [...this.memory];
    }
    try {
      return this.normalize(JSON.parse(raw || '[]'));
    } catch {
      return [];
    }
  }

  normalize(values) {
    if (!Array.isArray(values)) return [];
    return [
      ...new Set(
        values.filter(
          (id) => typeof id === 'string' && /^[a-z0-9-]+$/.test(id),
        ),
      ),
    ];
  }

  write(values) {
    this.memory = this.normalize(values);
    if (this.memoryOnly) return;
    try {
      localStorage.setItem(this.key, JSON.stringify(this.memory));
    } catch {
      this.memoryOnly = true;
    }
  }
}
