// Compile the supplied Markdown into the shared variant records, after V3.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {
  vehicleSpecifications: models,
  getSpecificationFields,
  isMissingSpecification,
} = require('../data/vehicle-specifications.js');
const { gaps } = require('../data/spec-gaps.js');
const normalize = (s) =>
  s
    .trim()
    .toLowerCase()
    .replace(/\s*[/·]\s*/g, (m) => (m.includes('/') ? '/' : ' '));
const key = (name, trim) =>
  normalize(name.replace(/Grand Limit$/, 'Grand Limited')) +
  ':' +
  normalize(trim);
const present = (value) =>
  value === 'Chưa công bố' || !isMissingSpecification(value);

function apply(data) {
  const targets = new Map(),
    metadata = new Map(),
    labels = new Map();
  const conflicts = [],
    remaining = {};
  let before = 0,
    after = 0,
    bullets = 0,
    processed = 0,
    added = 0;
  for (const model of models)
    model.variants.forEach((variant, i) => {
      const record = data[model.id][variant.id];
      delete record.v4;
      const rows = getSpecificationFields(model, i, data);
      for (const { id, label, group } of rows) {
        if (!metadata.has(id)) metadata.set(id, [label, group]);
        labels.set(normalize(label), id);
      }
      const base = new Map(
        rows.filter((r) => present(r.value)).map((r) => [r.id, r.value]),
      );
      const path = model.id + '/' + variant.id;
      const missing = (gaps[path] || []).filter((id) => !base.has(id));
      before += missing.length;
      targets.set(key(model.name, variant.name), {
        model,
        record,
        base,
        missing,
        path,
      });
    });
  for (const [id, label, group] of [
    ['trip_history', 'Lịch sử hành trình', 'Công nghệ'],
    ['safe_zone', 'Vùng an toàn', 'Công nghệ'],
    ['vehicle_design', 'Thiết kế', 'Khung gầm'],
  ])
    metadata.set(id, [label, group]);
  const input = fs
    .readFileSync('data/vinfast_missing_specs_v4.md', 'utf8')
    .replaceAll('**', '')
    .replaceAll('\\', '');
  const seen = new Set();
  for (const section of input.split(/^\d+\. /m).slice(1)) {
    const [heading, ...lines] = section.split(/\r?\n/);
    const target = targets.get(key(...heading.split(' — ')));
    assert(target, heading);
    const { model, record, base, path } = target;
    assert(!seen.has(model.id), heading);
    seen.add(model.id);
    const extra = [];
    function add(id, value, label) {
      assert(metadata.has(id), path + ' ' + id);
      assert(present(value), path + ' ' + id);
      processed++;
      const old = base.get(id);
      if (old != null) {
        const a = normalize(String(old)),
          b = normalize(value);
        if (
          a !== b &&
          !a.startsWith(b + ' (') &&
          !b.startsWith(a + ' (') &&
          !(
            id.startsWith('ung_dung') &&
            (value === 'Có' ||
              a.includes('tùy chọn') ||
              id.includes('tuy_chon'))
          )
        )
          conflicts.push([path, id, old, value]);
        return;
      }
      base.set(id, value);
      const [title, group] = metadata.get(id);
      extra.push([id, label || title, group, value]);
      added++;
    }
    const app =
      [...base.keys()].find((id) => id.startsWith('ung_dung')) || 'ung_dung';
    const field = (label, value) => {
      const unit = label.match(/ \((kg|lít|L|km|km\/h|W|kWh|giây)\)$/);
      if (unit) {
        label = label.slice(0, -unit[0].length);
        if (/^~?[\d.,]+$/.test(value)) value += ' ' + unit[1];
      }
      let id = labels.get(normalize(label));
      assert(id, label);
      if (id === 'dong_co' && !model.historical) id = 'motor_type';
      if (id === 'pedal_torque_sensor') id = 'vehicle_design';
      if (
        id === 'battery_configuration' &&
        label === 'Dung lượng pin' &&
        base.has('battery_usable')
      )
        id = 'battery_usable';
      if (id === 'range_mixed' && base.has('range_mixed_one_battery'))
        id = 'range_mixed_one_battery';
      if (id === 'do_xe_ngang_doc' && base.has('ho_tro_ngang_doc'))
        id = 'ho_tro_ngang_doc';
      else if (id === 'ho_tro_ngang_doc' && base.has('hsa')) id = 'hsa';
      if (
        id === 'location' &&
        base.has('dinh_vi_tuy_chon_') &&
        value === 'Tùy chọn'
      )
        return processed++;
      if (id === 'battery_info' && base.has('thong_tin_pin_tuy_chon_'))
        id = 'thong_tin_pin_tuy_chon_';
      if (
        id === 'den' &&
        lines.some((l) => l.startsWith('* Đèn pha: ' + value))
      )
        id = 'den_pha';
      add(id, value, labels.get(normalize(label)) === id ? label : undefined);
    };
    for (const line of lines) {
      if (!line.trim() || line.startsWith('### ')) continue;
      const match = line.trim().match(/^\* (.+?): (.+)$/);
      assert(match, line);
      const [, label, value] = match;
      bullets++;
      if (label === 'Quãng đường NEDC / Pin / Sạc') {
        // Petrol vehicles already resolve every field in these groups to N/A.
        assert(model.historical && value === 'Không áp dụng');
        processed += 3;
      } else if (label === 'Quãng đường thử nghiệm' && value.includes('; ')) {
        const [first, second] = value.split('; ');
        if (model.id === 'drgnfly') {
          add('range_pedal', first.replace(' hỗ trợ đạp', ''));
          add('range_throttle', second.replace(' thuần ga', ''));
        } else {
          add(
            'range_manufacturer_one_battery',
            first.replace(' với 1 pin', ''),
          );
          add('range_manufacturer_with_optional_battery', second);
        }
      } else if (label === 'Dung tích cốp' && value.includes('; ')) {
        const [main, aux] = value.split('; ');
        add('storage', main);
        add('storage_two_batteries', aux.replace(' khi lắp pin phụ', ''));
      } else if (label === 'Tìm xe, lịch sử hành trình, vùng an toàn') {
        for (const id of ['find_vehicle', 'trip_history', 'safe_zone'])
          add(id, value);
      } else if (label === 'Tính năng tìm xe / định vị E-Scooter') {
        add('find_vehicle', value);
        field('Định vị', value);
      } else if (
        label === 'Tính năng vị trí / lịch sử hành trình qua E-Scooter'
      ) {
        field('Định vị', value);
        add('trip_history', value);
      } else if (label === 'Ứng dụng' || label === 'Ứng dụng E-Scooter') {
        add(app, value === 'Tùy chọn' ? 'E-Scooter tùy chọn' : value);
      } else if (
        label === 'Tính năng ứng dụng tìm xe và định vị là tùy chọn' &&
        value === 'Có'
      ) {
        add('find_vehicle', 'Tùy chọn');
        field('Định vị', 'Tùy chọn');
      } else if (
        (label === 'Tính năng ứng dụng tùy chọn' && value === 'Có') ||
        (label === 'Tính năng kết nối E-Scooter' && value === 'Tùy chọn')
      ) {
        add(app, 'E-Scooter tùy chọn');
      } else {
        const parts =
          label === 'Apple CarPlay / Android Auto'
            ? [label]
            : label.split(' / ');
        for (const part of parts) field(part, value);
      }
    }
    if (extra.length) record.v4 = extra;
  }
  assert.equal(seen.size, 45);
  assert.equal(bullets, input.match(/^\* /gm).length);
  for (const { path, base, missing } of targets.values()) {
    const left = missing.filter((id) => !base.has(id));
    if (left.length) remaining[path] = left;
    after += left.length;
  }
  return {
    sections: seen.size,
    bullets,
    processed,
    added,
    before,
    after,
    remaining,
    conflicts,
  };
}
module.exports = apply;
if (require.main === module) {
  const { research } = require('../data/spec-research.js');
  console.log(JSON.stringify(apply(research)));
  const file = 'data/spec-research.js';
  const header = fs
    .readFileSync(file, 'utf8')
    .split('export const research = ')[0];
  fs.writeFileSync(
    file,
    header +
      'export const research = ' +
      JSON.stringify(research, null, 2) +
      ';\n',
  );
}
