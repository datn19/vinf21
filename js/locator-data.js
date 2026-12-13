import { api, allPublic } from './api.js';
import { localURL } from './routes.js';
import { hasCoordinates } from './locator-quality.js';

const cache = new Map();
export function readData(file) {
  if (!cache.has(file))
    cache.set(
      file,
      fetch(localURL('data/' + file + '.json'))
        .then((response) => {
          if (!response.ok) throw Error(file);
          return response.json();
        })
        .catch((error) => {
          cache.delete(file);
          throw error;
        }),
    );
  return cache.get(file);
}

export const fold = (value) =>
  String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const exact = (name) => name?.normalize('NFC').trim().toLowerCase();
const directories = new Map();
function prepare(item, wards) {
  if (!directories.has(item.province)) {
    const index = new Map();
    for (const w of wards[item.province] || []) {
      const short = exact(w).replace(/^(phường|xã|đặc khu) /, '');
      for (const key of ['=' + exact(w), '=' + short, fold(w), fold(short)]) {
        index.set(key, index.has(key) ? null : w);
      }
    }
    directories.set(item.province, index);
  }
  const directory = directories.get(item.province);
  // Preserve accents when resolving e.g. Mỹ Tho versus Mỹ Thọ.
  item.wardKey =
    directory.get('=' + exact(item.ward)) ||
    directory.get(fold(item.ward)) ||
    '';
  item.search = fold(
    [
      item.name,
      item.address,
      item.old_address,
      item.ward,
      item.wardKey,
      item.province,
      item.station_code,
      ...(item.other_codes || []),
      ...(item.other_names || []),
    ].join(' '),
  );
  item.gps = hasCoordinates(item);
  return item;
}

export function unpackStations(data) {
  return Object.entries(data.by_province).flatMap(([province, rows]) =>
    rows.map((row) => {
      const station = Object.fromEntries(
        data.columns.map((key, i) => [key, row[i]]),
      );
      return {
        ...data.defaults,
        ...station,
        province,
        id: 'vf-' + station.station_code,
        quality_flags: [
          ...data.defaults.quality_flags,
          ...(station.quality_flags || []),
        ],
        sources: [data.source],
        vehicle: 'car',
        kind: 'charge',
        types: station.charging_types,
        lat: station.latitude,
        lng: station.longitude,
      };
    }),
  );
}
export async function loadLocatorData(tab, wards) {
  const [data, scooters] = await Promise.all([
    tab === 'stations'
      ? readData('locator/stations.min')
      : allPublic('showrooms', 489)
          .then((locations) => ({ locations }))
          .catch(() => readData('locator/showrooms')),
    readData('locator/' + tab + '-scooter'),
  ]);
  const primary =
    tab === 'stations'
      ? unpackStations(data)
      : data.locations.map((x) => ({
          ...x,
          lat: x.latitude,
          lng: x.longitude,
          vehicle: 'car',
          kind: x.types.includes('car_service_center') ? 'service' : 'car',
        }));
  const bikes = scooters.map((x) => {
    const kind =
      tab === 'showrooms'
        ? 'scooter'
        : x.category === 'Trạm đổi pin'
          ? 'swap'
          : 'charge';
    return {
      ...x,
      kind,
      vehicle: 'bike',
      types: kind === 'scooter' ? ['car_showroom'] : [kind],
      address:
        x.reportedAddress ||
        x.verifiedAddress ||
        x.approximateAddress ||
        x.address,
      approximate:
        !x.reportedAddress && !x.verifiedAddress && !!x.approximateAddress,
      sources: [x.source],
      quality_flags: x.verificationIssues || [],
    };
  });
  return [...primary, ...bikes].map((item) => prepare(item, wards));
}

export async function stationDetail(item) {
  try {
    return await api('charging-stations/' + encodeURIComponent(item.id));
  } catch {}
  const index = await readData('locator/station-index');
  const shard = await readData(
    'locator/stations-' + index.provinces.indexOf(item.province),
  );
  return shard.stations.find((x) => x.station_code === item.station_code);
}

export function distance(a, b) {
  const radians = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * radians) / 2) ** 2 +
    Math.cos(a.lat * radians) *
      Math.cos(b.lat * radians) *
      Math.sin(((b.lng - a.lng) * radians) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}
