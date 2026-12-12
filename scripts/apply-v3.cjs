// Compile the supplied Markdown into the same per-variant records as V1/V2.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {
  vehicleSpecifications: models,
  getSpecificationFields,
} = require('../data/vehicle-specifications.js');
const input = fs.readFileSync('data/Data cần fill vào bảng (1).md', 'utf8');
const ids =
  'vf3/eco vf3/plus vf5 vf8-new vf-mpv7 vf2 vf6/eco vf8/eco vf-wild vf9/eco minio-green herio-green vf5-green nerio-green limo-green ec-van ebus fadil lux-a/174-rwd lux-sa/228-rwd president evo-grand-premia kinet viper vero-x feliz-ii evo-grand rasad sadie kyo feliz-2025 feliz-2027 evo-grand-limited evo-grand-ii evo amio-s amio flazz flazz-max amio-s2 zgoo evo-lite drgnfly evo-grand-lite evo-lite-neo'.split(
    ' ',
  );
const aliases = {
  'Giá tham chiếu': 'reference_price',
  ADAS: 'ho_tro_lai_xe_nang_cao_adas_',
  'Vô-lăng': 'steering_wheel',
  'Cảm biến sau': 'parking_sensors',
  'Màn hình': 'display',
  'Màn hình LED': 'passenger_display',
  'Apple CarPlay / Android Auto': 'phone_projection',
  'Phanh tay điện tử': 'parking_brake',
  'Quãng đường thuần điện NEDC': 'range_electric_nedc',
  'Động cơ': 'dong_co',
  'Pin phụ': 'battery_optional',
  'Bộ sạc': 'charger_power',
  'Giảm xóc': 'suspension',
  Khóa: 'key',
  Phanh: 'brakes',
  'Danh định': 'power_rated',
  'Toàn bộ': 'gross_weight',
  'Không tải': 'curb_weight',
  Sạc: 'charge_time_0_100',
  USB: 'usb',
  'Dẫn đường': 'phone_navigation',
  '1 pin': 'range_manufacturer_one_battery',
  'Hỗn hợp 1 pin': 'range_mixed_one_battery',
  'Hỗn hợp 2 pin': 'range_mixed_with_optional_battery',
  'Thử nghiệm': 'range_manufacturer',
  'Hỗ trợ đạp': 'range_pedal',
  'Thuần ga': 'range_throttle',
  'Chống nước': 'motor_water_resistance',
  'Tìm xe': 'find_vehicle',
  'Định vị': 'location',
  'Ứng dụng': 'ung_dung',
  'Kết nối E-Scooter': 'ung_dung',
  'E-Scooter': 'ung_dung',
  'Ứng dụng E-Scooter': 'ung_dung',
  'Thông tin pin': 'battery_info',
  'Tải trọng thùng': 'tai_trong_thung',
  'Cổng sạc': 'charge_connector',
  'Tải trọng hành lý nóc': 'tai_trong_hanh_ly_noc',
  'Số chỗ': 'seats',
  'Màn hình sau vô lăng': 'driver_display',
  'Hỗ trợ lái xe nâng cao (ADAS)': 'ho_tro_lai_xe_nang_cao_adas_',
  'Cấp điện ra ngoài (V2L)': 'cap_dien_ra_ngoai_v2l',
};
function apply(research) {
  const meta = {
    steering_wheel: ['Vô-lăng', 'Tiện nghi'],
    find_vehicle: ['Tìm xe', 'Công nghệ'],
    location: ['Định vị', 'Công nghệ'],
    battery_info: ['Thông tin pin', 'Công nghệ'],
  };
  const byLabel = {};
  const original = new Map();
  for (const model of models)
    model.variants.forEach((v, i) => {
      const rows = getSpecificationFields(model, i).filter((x) => !x.supplied);
      original.set(model.id + '/' + v.id, new Map(rows.map((x) => [x.id, x])));
      for (const x of rows) {
        meta[x.id] ??= [x.label, x.group];
        byLabel[x.label] = x.id;
      }
      delete research[model.id][v.id].v3;
    });
  const sections = input
    .replaceAll('\\', '')
    .split(/^\*\*\d+\. /m)
    .slice(1);
  assert.equal(sections.length, ids.length);
  let processed = 0,
    filled = 0,
    retained = 0,
    prices = 0;
  const unknown = new Set();
  for (const [index, section] of sections.entries()) {
    const [modelId, trim] = ids[index].split('/');
    const model = models.find((m) => m.id === modelId);
    const v = trim
      ? model.variants.find((x) => x.id === trim)
      : model.variants[0];
    const name = section
      .split(' (')[0]
      .replace(/^VinFast |^VF (?=DrgnFly)/, '')
      .replace('Grand Limit', 'Grand Limited');
    assert.equal(
      name.toLowerCase(),
      model.name.replace(/^VinFast |^VF (?=DrgnFly)/, '').toLowerCase(),
    );
    if (trim)
      assert(
        section.startsWith(name + ' (' + v.name) ||
          section.toLowerCase().includes(trim.replace('-', ' hp ')) ||
          section.includes('(' + trim[0].toUpperCase() + trim.slice(1) + ')'),
        trim,
      );
    const base = original.get(modelId + '/' + v.id),
      target = research[modelId][v.id];
    const extra = (target.v3 = []);
    const add = (id, value) => {
      processed++;
      if (id === 'reference_price') {
        if (v.price == null) target.priceLabel = value;
        prices++;
        return;
      }
      if (model.historical && id.startsWith('battery_')) {
        retained++;
        return;
      }
      if (!meta[id]) {
        unknown.add(id);
        return;
      }
      if (base.has(id) || extra.some((x) => x[0] === id)) {
        retained++;
        return;
      }
      extra.push([id, ...meta[id], value]);
      filled++;
    };
    for (const line of section
      .split('\n')
      .filter((l) => l.startsWith('* ') && l.trim() !== '*')) {
      if (line.startsWith('* **Pin:**')) {
        const parts = line
          .split('**Pin:**')[1]
          .split('|')
          .map((x) => x.trim());
        assert.equal(parts.length, 8);
        [
          'battery_chemistry',
          'battery_configuration',
          'battery_warranty',
          'battery_swap',
          'battery_weight',
          'battery_optional',
          'battery_voltage',
          'battery_rated_charge',
        ].forEach((id, i) =>
          add(
            id,
            parts[i].replace(/^(Bảo hành |Đổi pin: |Nặng |Pin phụ: )/, ''),
          ),
        );
        continue;
      }
      for (const part of line.slice(2).replace('**Khác:**', '').split('|')) {
        const pos = part.indexOf(':');
        assert(pos > 0, part);
        const label = part.slice(0, pos).trim(),
          value = part.slice(pos + 1).trim();
        if (label.startsWith('Pin (')) {
          for (const id of [
            'battery_usable',
            'battery_warranty',
            'battery_chemistry',
          ])
            add(id, value);
          continue;
        }
        for (const raw of label
          .replaceAll('Apple CarPlay / Android Auto', 'phone_projection')
          .replace('Hệ thống treo / giảm xóc', 'suspension')
          .replace('Phanh trước / sau', 'brakes')
          .replace('0–40 &', '0–40 km/h /')
          .split(/ \/ | & /)) {
          const unit = raw.match(/ \((kg|L|lít|giây|mm|phút|km\/h|kWh|kW)\)$/);
          const k = unit ? raw.slice(0, -unit[0].length) : raw;
          let id = k === 'định vị' ? 'location' : aliases[k] || byLabel[k] || k;
          if (/^0–/.test(k)) id = 'acceleration_' + k.match(/–(\d+)/)[1];
          if (k === 'Động cơ' && !model.historical) id = 'motor_type';
          if (id === 'range_manufacturer' && value.includes('pin phụ'))
            id += '_with_optional_battery';
          if (id === 'ung_dung')
            id =
              [...base.keys()].find((x) =>
                /^ung_dung|e_scooter|tinh_nang_ung_dung/.test(x),
              ) || id;
          if (id === 'do_xe_ngang_doc' && base.has('ho_tro_ngang_doc'))
            id = 'ho_tro_ngang_doc';
          add(
            id,
            unit && /^~?\d[\d., –]*$/.test(value)
              ? value + ' ' + unit[1]
              : value,
          );
        }
      }
    }
    if (!extra.length) delete target.v3;
  }
  console.log({ processed, filled, retained, prices, unknown: [...unknown] });
  assert.equal(unknown.size, 0);
}
module.exports = apply;
if (require.main === module) {
  const { research } = require('../data/spec-research.js');
  apply(research);
  const file = 'data/spec-research.js';
  fs.writeFileSync(
    file,
    fs.readFileSync(file, 'utf8').split('export const research = ')[0] +
      'export const research = ' +
      JSON.stringify(research, null, 2) +
      ';\n',
  );
}
