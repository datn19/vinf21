import { accessories } from '../data/accessories.js';
import { exteriorColors } from '../data/exterior-colors.js';
import { onRoadCost, plateEstimate } from './cost-calculations.js';
export function paints(v, variantId) {
  const palette = exteriorColors[v.id];
  return palette?.status === 'unverified'
    ? []
    : (palette?.colors || []).filter(
        (c) => !c.variantIds || c.variantIds.includes(variantId),
      );
}
export function extras(v) {
  return accessories.filter(
    (a) =>
      Number.isSafeInteger(a.price) &&
      (a.id === 'ACS40000094' ||
        (a.id === 'EEP69072176AB' &&
          ['vf3', 'vf2', 'minio-green', 'ec-van'].includes(v.id))),
  );
}
export function quote(v, b, province) {
  const version = v.variants.find((x) => x.id === b.variantId);
  const color = paints(v, b.variantId).find((x) => x.name === b.color);
  const extra = extras(v).find((a) => a.id === b.accessory);
  if (
    !version ||
    !Number.isSafeInteger(version.price) ||
    version.price <= 0 ||
    !color ||
    (!extra && b.accessory !== 'none')
  )
    return null;
  const price = version.price + (color.surcharge ?? 0);
  const plate = plateEstimate(
    { group: v.type, id: v.productId },
    price,
    province,
    false,
  );
  const { total } = onRoadCost({
    price,
    plate,
    registrationRate: v.type === 'scooter' ? 2 : 0,
    other: extra?.price || 0,
    road: 0,
    inspection: 0,
    insurance: 0,
  });
  return {
    basePrice: version.price,
    color: color.name,
    paint: color.surcharge ?? 0,
    accessoryId: b.accessory,
    accessory: extra?.name || '',
    accessoryPrice: extra?.price || 0,
    plate,
    total,
  };
}
