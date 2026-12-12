import {
  getSpecificationFields,
  comparisonStatus,
} from './vehicle-specifications.js';
import { gaps, gapFields } from './spec-gaps.js';

const sections = {
  performance: 'Vận hành',
  energy: 'Pin & Sạc',
  fuel: 'Nhiên liệu và khí thải',
  chassis: 'Khung gầm',
  safety: 'An toàn',
  equipment: 'Tiện nghi & Công nghệ',
  warranty: 'Bảo hành',
};
const groups = {
  'Kích thước': 'dimensions',
  'Động cơ và vận hành': 'performance',
  'Quãng đường': 'energy',
  Pin: 'energy',
  Sạc: 'energy',
  'Nhiên liệu và khí thải': 'fuel',
  'Khung gầm': 'chassis',
  'An toàn': 'safety',
  'Công nghệ': 'equipment',
  'Tiện nghi': 'equipment',
};
const overrides = {
  vehicle_warranty: 'warranty',
  battery_warranty: 'warranty',
  suc_chua_ban_hoc_sinh: 'dimensions',
  vat_lieu_khung: 'chassis',
  phanh_tai_sinh: 'chassis',
  kha_nang_leo_doc: 'performance',
  so_lui: 'performance',
  giam_sat_ap_suat_lop: 'safety',
  ga_tu_dong_co_ban: 'safety',
  tim_xe_lich_su_hanh_trinh_vung_an_toan: 'equipment',
};

export function detailSpecifications(model, index = 0) {
  const variant = model.variants[index];
  const fields = new Map(
    getSpecificationFields(model, index).map((f) => [f.id, f]),
  );
  for (const id of gaps[model.id + '/' + variant.id] || []) {
    if (fields.has(id)) continue;
    const [label, group] = gapFields[id];
    const status = comparisonStatus(model, variant, id, group, null);
    if (status !== 'not_applicable')
      fields.set(id, { id, label, group, status, value: null });
  }
  const rows = new Map(
    ['dimensions', ...Object.keys(sections)].map((key) => [key, []]),
  );
  for (const field of fields.values()) {
    const key = overrides[field.id] || groups[field.group] || field.group;
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key).push(field);
  }
  const dimensions = rows.get('dimensions');
  rows.delete('dimensions');
  return {
    dimensions,
    panels: [...rows]
      .filter(([, items]) => items.length)
      .map(([key, items]) => ({
        key,
        title: sections[key] || key,
        items,
      })),
    sources: [
      ...new Set([...fields.values()].map((f) => f.source).filter(Boolean)),
    ],
  };
}
