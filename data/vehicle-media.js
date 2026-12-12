// Chỉ Live Server cục bộ được dùng ảnh chưa xác minh quyền phân phối.
export const localVehicleMedia =
  typeof __VINF_PUBLIC_BUILD__ === 'undefined' &&
  ['localhost', '127.0.0.1', '[::1]'].includes(globalThis.location?.hostname);

// Dùng lại ảnh tách nền đã có trong kho công khai.
export const studioCards = {
  ebus: 'assets/studio/ebus/card.webp',
  ecvan: 'assets/studio/ec-van/CE18.webp',
  kinet: 'assets/studio/kinet/kinet-do.webp',
  viper: 'assets/studio/viper/red.webp',
};

// Catalog paths are relative to assets/. Official URLs already include their origin.
export function vehicleAsset(image, prefix = '') {
  if (!image || image.startsWith('https://')) return image || '';
  return prefix + (image.startsWith('assets/') ? image : 'assets/' + image);
}
