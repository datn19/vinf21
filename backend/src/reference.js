import { createHash } from 'node:crypto';

// Stable for existing records too. Ownership checks still use UID and internal ID.
export function reference(item) {
  const prefix = item.vehicleSnapshot?.items
    ? 'PK'
    : item.vehicleSnapshot?.service
      ? 'BD'
      : item.scheduledAt
        ? 'LT'
        : 'DH';
  const hash = createHash('sha256')
    .update(prefix + ':' + item._id)
    .digest('hex');
  const value = BigInt('0x' + hash.slice(0, 15))
    .toString(36)
    .toUpperCase()
    .padStart(12, '0');
  return prefix + '-' + value.match(/.{4}/g).join('-');
}
export function present(item) {
  return { ...item, code: reference(item) };
}
