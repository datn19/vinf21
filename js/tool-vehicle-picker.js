import { normalize } from '../data/products.js';

export const maxComparisonVehicles = 4;

export function vehicleTypePicker(hideLabel = false) {
  return `<label>${hideLabel ? '<span class="visually-hidden">Loại phương tiện</span>' : 'Loại phương tiện'}<select name="vehicleType"><option value="car">Ô tô</option><option value="scooter">Xe máy điện</option></select></label>`;
}

export const typePicker = vehicleTypePicker();
export const vehicleType = (product) =>
  product.group === 'scooter' ? 'scooter' : 'car';

export function fillModels(
  select,
  products,
  type,
  { placeholder, search = '', selected } = {},
) {
  const searchKey = value => normalize(value.toLowerCase()).replace(/\s/g, '');
  const query = searchKey(search);
  const matches = products.filter(
    (p) =>
      vehicleType(p) === type && searchKey(p.name).includes(query),
  );
  select.replaceChildren(...matches.map((p) => new Option(p.name, p.id)));
  if (placeholder)
    select.prepend(
      new Option(matches.length ? placeholder : 'Không tìm thấy mẫu xe', ''),
    );
  select.selectedIndex = 0;
  if (matches.some((p) => p.id === selected)) select.value = selected;
}
