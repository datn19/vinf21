
export const localVehicleMedia =
  typeof __VINF_PUBLIC_BUILD__ === 'undefined' &&
  ['localhost', '127.0.0.1', '[::1]'].includes(globalThis.location?.hostname);

export const studioCards = {
  ebus: 'assets/studio/ebus/card.webp',
  ecvan: 'assets/studio/ec-van/CE18.webp',
  kinet: 'assets/studio/kinet/kinet-do.webp',
  viper: 'assets/studio/viper/red.webp',
};

export function vehicleAsset(image, prefix = '') {
  if (!image || image.startsWith('https://')) return image || '';
  return prefix + (image.startsWith('assets/') ? image : 'assets/' + image);
}
