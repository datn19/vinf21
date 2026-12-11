import { normalize } from '../data/products.js';

export const VEHICLE_SORT_OPTIONS = [
  ['featured', 'Xe nổi bật'],
  ['bestseller', 'Bán chạy nhất'],
  ['price-asc', 'Giá thấp đến cao'],
  ['price-desc', 'Giá cao đến thấp'],
  ['name-asc', 'Tên A–Z'],
  ['name-desc', 'Tên Z–A'],
];

const nameOrder = new Intl.Collator('vi', {
  numeric: true,
  sensitivity: 'base',
});

const searchName = (value) => normalize(value).replace(/[\s-]+/g, '');

export function sortVehicleResults(items, order, describe, query = '') {
  const keyword = order === 'featured' && searchName(query);
  return items
    .map((item) => {
      const details = describe(item);
      const name = keyword && searchName(details.name);
      const relevance = !keyword
        ? 0
        : name === keyword
          ? 3
          : name.startsWith(keyword)
            ? 2
            : name.includes(keyword)
              ? 1
              : 0;
      return { item, ...details, relevance };
    })
    .sort((a, b) => {
      const name = nameOrder.compare(a.name, b.name);
      if (order === 'name-asc' || order === 'name-desc')
        return order === 'name-asc' ? name : -name;
      const ranked = a.rank - b.rank || name;
      if (order === 'bestseller')
        return Number(b.bestseller) - Number(a.bestseller) || ranked;
      if (order === 'price-asc' || order === 'price-desc') {
        if (a.price === null) return b.price === null ? ranked : 1;
        if (b.price === null) return -1;
        return (a.price - b.price) * (order === 'price-asc' ? 1 : -1) || ranked;
      }
      return b.relevance - a.relevance || ranked;
    })
    .map(({ item }) => item);
}
