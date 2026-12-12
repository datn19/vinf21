// Run with V1 and V2 paths, or replay the normalized inputs in the audit.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {
  vehicleSpecifications: models,
  getBaseSpecificationFields,
  canonicalFields,
  specificationGroupOrder,
  specificationStatus,
} = require('../data/vehicle-specifications.js');
const { products } = require('../data/products.js');
const auditFile = 'research/vinfast_spec_integration.json';
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8').trim());
const aliases = {
  chieu_cao_yen: 'seat_height',
  quang_duong_thuan_dien_nedc: 'range_electric_nedc',
  loai_pin: 'battery_chemistry',
  doi_pin: 'battery_swap',
  camera_lui: 'rear_camera',
  camera_360: 'surround_camera',
  adas: 'ho_tro_lai_xe_nang_cao_adas_',
  ho_tro_lai_xe_nang_cao_adas: 'ho_tro_lai_xe_nang_cao_adas_',
  cong_usb: 'usb',
  day_sac_di_dong: 'mobile_charger',
  bo_sac_tai_nha: 'home_charger',
  chuan_cong_sac: 'charge_connector',
  ban_kinh_quay_vong: 'turning_radius',
  bao_hanh_xe: 'vehicle_warranty',
  bao_hanh_pin: 'battery_warranty',
  man_hinh_cam_ung: 'display',
  man_hinh_trung_tam: 'display',
  man_hinh: 'display',
  la_zang: 'wheels',
  chat_lieu_boc_ghe: 'seat_material',
  dan_dong: 'drivetrain',
  treo_truoc_sau: 'suspension',
  phanh_truoc_sau: 'brakes',
  phanh_tay_dien_tu_va_giu_phanh_tu_dong: 'parking_brake',
  phanh_tay_dien_tu: 'parking_brake',
  tro_luc_lai: 'steering_assist',
  loc_cabin: 'cabin_filter',
  loc_khong_khi_cabin: 'cabin_filter',
  lop: 'tires',
  kich_thuoc_khoang_hang: 'cargo_dimensions',
  loai_dong_co: 'motor_type',
  chong_nuoc_dong_co: 'motor_water_resistance',
  khoi_luong_pin: 'battery_weight',
  khoa_xe: 'key',
  dien_ap_danh_dinh_cua_pin: 'battery_voltage',
  dung_luong_danh_dinh_cua_pin: 'battery_rated_charge',
  tai_trong_noc: 'tai_trong_hanh_ly_noc',
  tpms: 'giam_sat_ap_suat_lop',
  cam_bien_do_xe: 'parking_sensors',
  apple_carplay_android_auto: 'phone_projection',
  fota: 'cap_nhat_phan_mem_tu_xa',
  ga_tu_dong: 'ga_tu_dong_co_ban',
  range_std: 'range_manufacturer_with_optional_battery',
  app_ket_noi: 'ung_dung_vinfast_e_scooter',
  ho_tro_lai_cao_toc: 'ho_tro_lai_tren_cao_toc',
  am_thanh: 'he_thong_loa',
  sac_khong_day: 'wireless_phone_charging',
};

function normalizeInputs() {
  if (process.argv.length === 2) {
    const { catalog, records } = read(auditFile);
    return {
      catalog,
      records: records.map(({ decision, reason, key, ...input }) => input),
    };
  }
  const [a, b] = process.argv.slice(2).map(read);
  const catalog = { ...a.fieldCatalog };
  for (const { fieldName, label, group, unit } of b.fieldCatalog.fields)
    catalog[fieldName] = { label, group, unit };
  const records = [];
  for (const [batch, list] of Object.entries({
    V1: a.supplemented_specs ?? a.addedSpecs,
    mapping: a.mapping_errors ?? a.mappingErrors,
    exclusions: a.not_applicable_specs ?? a.notApplicable,
    pending: a.unverified_specs ?? a.unverified,
    V2: b.phase2UnverifiedResolutions,
    audit: b.v1AuditCorrections,
    additions: b.newVehicles.flatMap((vehicle) => vehicle.specs),
  })) {
    for (const x of list) {
      records.push({
        batch,
        vehicleId: x.vehicleId,
        variantId: x.variantId,
        fieldName: x.fieldName,
        proposed:
          x.newValue ?? x.addedValue ?? x.expectedCanonicalValue ?? null,
        unit: x.unit || undefined,
        confidence: x.confidence || undefined,
        status: x.status,
        source: x.sourceUrl,
        file: x.sourceFilePath ?? x.sourceFile,
        note: x.note || x.reason || x.recommendedFix,
      });
    }
  }
  return { catalog, records };
}
const { catalog, records } = normalizeInputs();
const cells = new Map();
const metadata = new Map();
const research = {};
const baseline = {
  models: models.length,
  variants: 0,
  fields: 0,
  alternatives: 0,
  duplicateKeys: 0,
  unmapped: [],
  conflicts: {},
};
const variantPaths = new Map();
for (const product of products)
  if (!models.some((m) => m.id === (product.detailPath || product.id)))
    baseline.unmapped.push(product.id);
assert.deepEqual(baseline.unmapped, []);
function cellFor(path, id) {
  const key = path + '/' + id;
  if (!cells.has(key)) {
    const { model, variant } = variantPaths.get(path);
    const cell = { key, model, variant, id, inputs: [] };
    cells.set(key, cell);
  }
  return cells.get(key);
}
for (const model of models) {
  if (model.conflicts.length) baseline.conflicts[model.id] = model.conflicts;
  research[model.id] = {};
  model.variants.forEach((variant, index) => {
    const path = model.id + '/' + variant.id;
    assert(!variantPaths.has(path), path);
    variantPaths.set(path, { model, variant });
    research[model.id][variant.id] = { rows: [], statuses: {} };
    const raw = getBaseSpecificationFields(model, index);
    baseline.variants++;
    baseline.fields += raw.length;
    baseline.duplicateKeys += raw.length - new Set(raw.map((f) => f.id)).size;
    baseline.alternatives += raw.filter((f) => f.alternatives.length).length;
    for (const [id, field] of canonicalFields(model, index)) {
      const cell = cellFor(path, id);
      cell.base = field;
      if (!metadata.has(id))
        metadata.set(id, { label: field.label, group: field.group });
    }
    if (!model.historical)
      cellFor(path, 'reference_price').base = {
        value: variant.price,
        source: model.source,
      };
  });
}
const newVariants = {
  'vf5-green': 'green',
  rasad: 'dual-battery',
  sadie: 'dual-battery',
};
for (const input of records) {
  const { vehicleId, variantId, fieldName } = input;
  const model =
    products.find((p) => p.id === vehicleId)?.detailPath || vehicleId;
  const path =
    model +
    '/' +
    (variantId === 'reference' ? newVariants[model] || variantId : variantId);
  assert(variantPaths.has(path), path);
  let id = aliases[fieldName] || fieldName;
  if (fieldName === 'range_mixed')
    id += model === 'evo-grand' ? '_one_battery' : '_with_optional_battery';
  // Both scooters quote the pack total, never a measured usable capacity.
  if (id === 'battery_usable' && ['sadie', 'rasad', 'drgnfly'].includes(model))
    id = 'battery_configuration';
  if (model === 'evo-grand-premia' && id === 'hsa') id = 'do_xe_ngang_doc';
  const cell = cellFor(path, id);
  input.key = cell.key;
  cell.inputs.push(input);
  const meta = catalog[fieldName];
  assert(meta || metadata.has(id), fieldName);
  if (!metadata.has(id))
    metadata.set(id, { label: meta.label, group: meta.group });
  cell.unit ||= input.unit || meta?.unit;
}
metadata.set('wireless_phone_charging', {
  label: 'Sạc không dây cho điện thoại',
  group: 'Công nghệ',
});
metadata.set('range_electric_nedc', {
  label: 'Quãng đường thuần điện NEDC',
  group: 'Quãng đường',
});
// Page-level checks against the Vietnamese primary documents. Keep the original
// proposals in the audit, including the ones contradicted by the source tables.
const documents = [
  'https://static-cms-prod.vinfastauto.com/brochure_vf_2.pdf',
  'https://static-cms-prod.vinfastauto.com/20260717_so-bao-hanh-vf-2_20260824.pdf',
  'https://static-cms-prod.vinfastauto.com/brochure/26052026/VF%208%20The%20he%20moi_Brochure_final%2020.05.pdf',
  'https://static-cms-prod.vinfastauto.com/statics/shared/10042026-Brochur-%20VF-7.pdf',
  'https://static-cms-prod.vinfastauto.com/statics/owner-manual/e-scooter/ESPCMDABOL002-01-EVO_LITE_NEO_ESPC_BOL_OWNER_MANUAL.pdf',
  'https://static-cms-prod.vinfastauto.com/brochure/18112026/18112026-Brochure-VF-5-Green.pdf',
  'https://shop.vinfastauto.com/on/demandware.static/-/Sites-app_vinfast_vn-Library/default/dw671c2ce9/Document/Vinfast_EvoGrand_Brochure_FA_2025-07.pdf',
  'https://static-cms-prod.vinfastauto.com/brochure/11112026/11112026-Brochure-VF-8.pdf',
  'https://static-cms-prod.vinfastauto.com/brochure/11112026/11112026-Brochure-VF-6.pdf',
  'https://static-cms-prod.vinfastauto.com/bol00011007-user-manual-e-bike-vie.pdf',
];
const checks = {};
function verify(path, document, page, note, fields) {
  for (const [id, value] of Object.entries(fields))
    checks[path + '/' + id] = {
      source: documents[document] + '#page=' + page,
      note,
      value,
    };
}
verify('vf2/reference', 0, 2, 'Lighting rows in the exterior table', {
  den_pha: 'LED',
  den_hau: 'Halogen',
});
verify('vf2/reference', 1, 8, 'Vehicle and traction battery coverage', {
  vehicle_warranty: true,
  battery_warranty: true,
});
verify(
  'vf8-new/reference',
  2,
  6,
  '4,701 mm, FWD, 60.13 kWh. Chargers are accessories.',
  {
    suspension: true,
    mobile_charger: '3,5 kW (phụ kiện chính hãng)',
    home_charger: '7,4 kW (phụ kiện chính hãng)',
    hdc: true,
    ess: 'Có',
    wireless_phone_charging: true,
    usb: 'Hàng trước: 1 USB-A, 1 USB-C; hàng sau: 2 USB-C',
    giam_sat_ap_suat_lop: 'dTPMS',
  },
);
verify('vf8-new/reference', 2, 7, 'Highway assistance is listed as included', {
  ho_tro_lai_tren_cao_toc: 'Có',
});
verify('vf7/eco', 3, 13, 'Eco mirror equipment and comfort columns', {
  guong_chieu_hau: true,
  wireless_phone_charging: 'Không',
  man_hinh_hien_thi_hud: true,
});
for (const variant of ['eco', 'plus', 'awd']) {
  verify('vf7/' + variant, 3, 14, 'Driver assistance by trim', {
    ho_tro_lai_tren_cao_toc: variant === 'eco' ? 'Không' : 'Có',
    surround_camera: variant === 'eco' ? 'Không' : 'Có',
  });
}
verify(
  'evo-lite-neo/reference',
  4,
  61,
  'Owner manual §9.2, dimensions and wheelbase',
  { dimensions: true, wheelbase: true },
);
verify(
  'vf5-green/green',
  5,
  2,
  'Green equipment rows. Rear camera is an accessory.',
  {
    rear_camera: 'Phụ kiện chính hãng',
    cap_nhat_phan_mem_tu_xa: 'FOTA',
    tro_ly_ao: 'Không',
  },
);
verify(
  'evo-grand/reference',
  6,
  4,
  'Keep 0–40 and 0–50 km/h as separate tests',
  { acceleration_40: 'Dưới 16 giây (1 người 65 kg)' },
);
for (const variant of ['eco', 'plus']) {
  const eco = variant === 'eco';
  verify('vf8/' + variant, 7, 18, '4,750 mm, 87.7 kWh, 150/300 kW', {
    che_do_lai: true,
    cop_sau_dong_mo: true,
    ...(!eco ? { range_wltp: true } : {}),
  });
  verify('vf8/' + variant, 7, 19, 'Comfort and safety columns, 87.7 kWh', {
    ghe_lai: true,
    ess: true,
    cua_so_troi: true,
    man_hinh_hien_thi_hud: true,
    wireless_phone_charging: eco ? 'Không' : 'Có',
  });
  verify('vf8/' + variant, 7, 20, '360° camera included on both trims', {
    surround_camera: 'Có',
  });
  verify(
    'vf6/' + variant,
    8,
    11,
    '59.6 kWh, 485/460 km NEDC. Keep wheel package differences open.',
    {
      man_hinh_hien_thi_hud: eco ? 'Không' : 'Có',
      surround_camera: eco ? 'Không' : 'Có',
      ho_tro_lai_tren_cao_toc: eco ? 'Không' : 'Có',
      mobile_charger: '3,5 kW (phụ kiện chính hãng)',
      home_charger: '7,4 kW (phụ kiện chính hãng)',
      giam_sat_ap_suat_lop: 'Có',
      ...(eco
        ? { wheels: '17 inch' }
        : { cabin_filter: 'Combi 1.0', tui_khi: '7' }),
    },
  );
}
verify(
  'vf5-green/green',
  5,
  2,
  'Green rear ventilation and equipment columns',
  {
    cua_gio_hang_ghe_sau: 'Có',
    mobile_charger: true,
    isofix: true,
    usb: true,
    wireless_phone_charging: true,
    ghe_phu: true,
    hang_ghe_thu_hai: true,
  },
);
// One V2 record contains two measurements. Preserve both seating conditions.
const cargo = records.find(
  (x) => x.batch === 'V2' && x.key === 'vf2/reference/cargo_rear',
);
const volumes =
  /^(\d+ L) \(dựng hàng ghế sau\); (\d+ L) \(gập hàng ghế sau\)$/.exec(
    cargo.proposed,
  );
assert(volumes && cargo.confidence === 'high');
for (const [i, id] of ['cargo_rear', 'cargo_folded'].entries())
  checks['vf2/reference/' + id] = {
    source: cargo.source,
    note: cargo.proposed,
    value: volumes[i + 1],
    batch: 'V2',
  };
for (const key of Object.keys(checks)) {
  const [model, variant, id] = key.split('/');
  cellFor(model + '/' + variant, id);
}
// Hold a fixed comparison scope, including sibling trims even if only one has a value.
for (const model of models) {
  const ids = new Set(
    [...cells.values()].filter((c) => c.model === model).map((c) => c.id),
  );
  for (const variant of model.variants) {
    const path = model.id + '/' + variant.id;
    for (const id of ids) cellFor(path, id);
    if (!model.historical && model.id !== 'vf-wild')
      cellFor(path, 'tieu_thu_nhien_lieu_ket_hop').exclude = true;
  }
}
const corrections = {
  'vf8/eco/ghe_lai': ['Chỉnh điện 8 hướng, có sưởi', 'Chỉnh điện 6 hướng'],
  'vf7/eco/guong_chieu_hau': [
    'Chỉnh điện, gập điện, báo rẽ',
    'Chỉnh điện, gập điện, báo rẽ, sấy gương, tự chỉnh khi lùi, nhớ vị trí',
  ],
  'vf8-new/reference/suspension': [
    'Giảm chấn thích ứng FSD ở cả hai trục',
    'MacPherson / Đa liên kết (tích hợp giảm chấn thích ứng FSD ở cả hai trục)',
  ],
  'evo-lite-neo/reference/dimensions': [
    '1.806 × 678 × 1.132 mm',
    '1.806 × 678 × 1.123 mm',
  ],
  'evo-lite-neo/reference/wheelbase': ['1.280 mm', '1.282 mm'],
};
const mappingFixes = new Set([
  'vf3/eco/turning_radius',
  'vf3/plus/turning_radius',
  'nerio-green/reference/cop_sau_dong_mo',
  'limo-green/reference/guong_chieu_hau',
  'drgnfly/reference/charge_time_0_100',
]);
const review = {
  vf2: ['display'],
  vf7: ['cargo_folded', 'acceleration_100'],
  vf3: ['rear_camera'],
  vf6: [
    'curb_weight',
    'payload',
    'range_wltp',
    'cabin_filter',
    'man_hinh_hien_thi_hud',
    'battery_chemistry',
  ],
  vf8: [
    'range_wltp',
    'surround_camera',
    'che_do_lai',
    'ess',
    'man_hinh_hien_thi_hud',
    'cop_sau_dong_mo',
    'cua_so_troi',
  ],
  'vf5-green': [
    'cargo_front',
    'ho_tro_lai_xe_nang_cao_adas_',
    'vehicle_warranty',
  ],
  'feliz-2027': ['wheelbase', 'curb_weight'],
  'amio-s': ['charger_power'],
  kinet: ['hsa'],
};
function rejection(cell, x) {
  const { model, variant, id } = cell;
  if (checks[cell.key]) return;
  if (!x.source?.startsWith('https://')) return 'Missing source';
  if (model.id === 'ebus') return 'EB 6 configuration not established';
  if (id === 'reference_price') return 'No single price for this configuration';
  if (x.confidence !== 'official' && x.confidence !== 'high')
    return 'Requires independent confirmation of configuration or measurement';
  if (
    review[model.id]?.includes(id) &&
    !(model.id === 'vf8' && variant.id === 'plus' && id === 'range_wltp')
  )
    return 'Year, trim, equipment or test condition not established';
  if (
    ['lux-a', 'lux-sa'].includes(model.id) &&
    /228-(awd|rwd)/.test(variant.id) &&
    /tieu-chuan/.test(x.source) &&
    ['tires', 'wheels', 'gross_weight', 'curb_weight'].includes(id)
  )
    return 'Standard trim source does not establish this configuration';
  if (['rasad', 'sadie'].includes(model.id) && id === 'seats')
    return 'Hill test load is not certified seating capacity';
  if (
    id.startsWith('acceleration_') &&
    parseInt(
      cells.get(model.id + '/' + variant.id + '/top_speed')?.base?.value,
    ) < Number(id.split('_')[1])
  )
    return 'Test speed exceeds vehicle limit';
  if (
    x.batch === 'audit' &&
    !['vehicle_warranty', 'battery_warranty', 'drivetrain'].includes(id)
  )
    return 'Correction requires matching primary evidence';
}
function normalizedValue(x) {
  if (x.status === 'not_equipped') return 'Không';
  if (
    x.fieldName === 'man_hinh_hien_thi_hud' &&
    x.proposed === 'Không (tùy chọn)'
  )
    return 'Tùy chọn';
  if (
    x.unit &&
    /^(kg|mm|km\/h|giây|W|kW|m|km|L|kWh|Nm|inch)$/.test(x.unit) &&
    /^[\d.,]+$/.test(x.proposed)
  )
    return x.proposed + ' ' + x.unit;
  return x.proposed;
}

const unresolved = [];
const changes = [];
const counts = {};
const units = {
  range_manufacturer: 'km',
  display: 'inch',
  tui_khi: 'túi khí',
  vehicle_warranty: 'năm / km',
  battery_warranty: 'năm / km',
  wheelbase: 'mm',
  ground_clearance: 'mm',
  seat_height: 'mm',
  payload: 'kg',
  curb_weight: 'kg',
  gross_weight: 'kg',
  top_speed: 'km/h',
  turning_radius: 'm',
  cargo_rear: 'L',
  cargo_folded: 'L',
  cargo_front: 'L',
  reference_price: 'VNĐ',
  battery_weight: 'kg',
  torque: 'Nm',
  charge_dc: 'kW',
  charge_ac: 'kW',
  charger_power: 'W',
  charge_time_0_100: 'giờ',
  range_wltp: 'km',
  phat_thai_co2: 'g/km',
};
function increment(obj, key) {
  obj[key] = (obj[key] || 0) + 1;
}
const disputed = new Set([
  'vf8/eco/tui_khi',
  'drgnfly/reference/charge_time_0_100',
  'amio-s/reference/range_manufacturer',
  'vf6/plus/wheels',
  'vf7/awd/reference_price',
]);
const scope = [];
for (const cell of cells.values()) {
  const { key, model, variant, id, base, inputs } = cell;
  const { label, group } = metadata.get(id);
  assert(
    specificationGroupOrder.includes(group) || id === 'reference_price',
    key + ' ' + group,
  );
  const target = research[model.id][variant.id];
  const correction = corrections[key];
  const check = checks[key];
  const conflict =
    disputed.has(key) ||
    (!check &&
      inputs.some(
        (x) =>
          x.status === 'conflicted' ||
          (x.batch === 'audit' &&
            id === 'reference_price' &&
            variant.price !== Number(x.proposed.replaceAll('.', ''))),
      ));
  const exclusion =
    cell.exclude ||
    inputs.some((x) => x.batch === 'exclusions') ||
    (id === 'acceleration_50' && ['zgoo', 'evo-lite'].includes(model.id)) ||
    (id === 'acceleration_40' && model.id === 'flazz');
  let status = specificationStatus(base?.value);
  let value = base?.value ?? null;
  let reason = 'No matching source for this configuration';
  if (exclusion) {
    assert.equal(value, null, key);
    status = 'not_applicable';
  } else if (conflict) {
    reason = 'Conflicting source, model year or equipment package';
    status = 'conflicted';
  }
  const before = mappingFixes.has(key) ? 'mapping_error' : status;
  let winner;
  for (const x of inputs) {
    if (
      check &&
      check.value !== true &&
      x.proposed !== check.value &&
      (x.status === 'conflicted' ||
        base ||
        x.proposed === 'Không' ||
        id === 'man_hinh_hien_thi_hud')
    ) {
      x.decision = 'rejected';
      x.reason = check.note;
    } else if (x.batch === 'pending' || x.status === 'unverified') {
      x.decision = 'skipped';
      x.reason = 'Insufficient evidence or superseded by follow-up';
    } else if (x.batch === 'exclusions') {
      x.decision = 'not_applicable';
    } else if (exclusion) {
      x.decision = 'rejected';
      x.reason = 'Incompatible with top speed';
    } else if (conflict && x.batch !== 'mapping') {
      x.decision = 'conflicting';
      x.reason = reason;
    } else if (correction && x.proposed === correction[1]) {
      winner = x;
      x.decision = 'corrected';
    } else if (x.batch === 'mapping') {
      x.decision = mappingFixes.has(key) ? 'mapped' : 'skipped';
      x.reason = mappingFixes.has(key)
        ? 'Canonical lookup or measurement normalization'
        : 'Already represented; retain original measurement and scope';
      if (id === 'do_xe_ngang_doc')
        x.reason = 'Hill parking is distinct from hill start assist';
      if (id === 'wheelbase')
        x.reason = 'Already displayed. Unit normalized from cm to mm';
      if (id === 'turning_radius' && !base) {
        assert.equal(
          canonicalFields(model, model.variants.indexOf(variant)).get(
            'turning_diameter',
          ).value,
          '9 m',
        );
        winner = x;
      }
    } else if (base?.value != null) {
      x.decision = 'skipped';
      x.reason = 'Existing value retained';
    } else {
      const problem = rejection(cell, x);
      if (problem) {
        x.decision = 'rejected';
        x.reason = reason = problem;
      } else if (!winner || x.batch === 'audit') {
        if (winner) {
          winner.decision = 'skipped';
          winner.reason = 'Superseded by the reviewed V2 audit';
        }
        winner = x;
        x.decision = 'accepted';
      } else x.decision = 'skipped';
    }
  }
  if (check && !base && !winner && check.value !== true) {
    winner = { proposed: check.value, source: check.source };
    check.added = true;
  }
  if (correction) {
    assert.equal(value, correction[0]);
    assert(winner, key);
    changes.push({
      key,
      original: value,
      replacement: correction[1],
      source: check.source,
      reason:
        id === 'suspension'
          ? 'Brochure confirms front and rear suspension types. Preserve the original FSD damper detail.'
          : check.note,
    });
  }
  if (winner) {
    value =
      check && check.value !== true ? check.value : normalizedValue(winner);
    assert(value && !/ vs |undefined|\bNaN\b/.test(value), key);
    status = specificationStatus(value);
    target.rows.push([
      id,
      label,
      group,
      value,
      check?.source || winner.source,
      ...(correction ? [correction[0]] : []),
    ]);
  }
  if (status === 'conflicted' || status === 'not_applicable')
    target.statuses[id] = status;
  const data = {
    vehicleId: model.id,
    vehicleName: model.name,
    variantId: variant.id,
    variantName: variant.name,
    fieldName: id,
    fieldLabel: label,
    specificationGroup: group,
  };
  scope.push({
    ...data,
    before,
    status,
    emptyBefore: base?.value == null,
    emptyAfter: value == null,
  });
  if (['unverified', 'conflicted', 'mapping_error'].includes(status)) {
    unresolved.push({
      ...data,
      currentValue: value,
      expectedUnit:
        cell.unit ||
        units[id] ||
        (id.startsWith('acceleration_') ? 'giây' : null),
      missingReason: reason,
      status,
      previousSources: [
        ...new Set(
          [
            base?.source,
            ...inputs.map((x) => x.source),
            model.source,
            ...(key === 'vf6/plus/wheels'
              ? [documents[8] + '#page=11']
              : key === 'vf8/eco/tui_khi'
                ? [documents[7] + '#page=20']
                : []),
          ].filter(Boolean),
        ),
      ],
      researchNotes: [
        ...new Set(
          [
            reason,
            ...inputs.map((x) => x.note),
            ...inputs
              .filter((x) => x.proposed)
              .map((x) => 'Candidate only — ' + x.proposed),
            key === 'vf6/plus/wheels'
              ? 'The November brochure specifies 18 inch wheels. Confirm the exact Plus package before changing 19 inch.'
              : null,
            key === 'vf8/eco/tui_khi'
              ? 'The November brochure lists 10 airbags on Eco. Existing product data lists 11.'
              : null,
            ...(key === 'drgnfly/reference/charge_time_0_100' ||
            key === 'amio-s/reference/range_manufacturer'
              ? model.conflicts
              : []),
          ].filter(Boolean),
        ),
      ],
    });
  }
}
function summarize(list) {
  const before = {},
    after = {};
  for (const x of list) {
    increment(before, x.before);
    increment(after, x.status);
  }
  const applicable = list.length - (after.not_applicable || 0);
  const resolved = (after.verified || 0) + (after.not_equipped || 0);
  const applicableRows = list.filter((x) => x.status !== 'not_applicable');
  return {
    before,
    after,
    applicable,
    emptyBefore: applicableRows.filter((x) => x.emptyBefore).length,
    emptyAfter: applicableRows.filter((x) => x.emptyAfter).length,
    missingBefore:
      applicable - (before.verified || 0) - (before.not_equipped || 0),
    missingAfter: applicable - resolved,
    completenessPct: Number(((100 * resolved) / applicable).toFixed(2)),
  };
}
const summary = summarize(scope);
assert.equal(summary.missingAfter, unresolved.length);
for (const { batch, decision } of records)
  increment((counts[batch] ||= {}), decision);
const byVariant = Object.fromEntries(
  [...variantPaths].map(([path]) => [
    path,
    summarize(scope.filter((x) => x.vehicleId + '/' + x.variantId === path)),
  ]),
);
const decisions = {};
for (const record of records) increment(decisions, record.decision);
const imports = {
  V1: counts.V1.accepted,
  V2:
    counts.V2.accepted +
    counts.audit.accepted +
    counts.additions.accepted +
    Object.values(checks).filter((x) => x.added && x.batch === 'V2').length,
  primary: Object.values(checks).filter((x) => x.added && !x.batch).length,
  mapped: counts.mapping.mapped,
  corrected: changes.length,
};
const report = {
  summary,
  imports,
  decisions,
  counts,
  baseline,
  changes,
  checks,
  byVariant,
  catalog,
  records,
};
const remaining = {
  summary,
  byVehicle: {},
  byVariant: {},
  byGroup: {},
  records: unresolved,
};
for (const x of unresolved) {
  increment(remaining.byVehicle, x.vehicleId);
  increment(remaining.byVariant, x.vehicleId + '/' + x.variantId);
  increment(remaining.byGroup, x.specificationGroup);
}
const json = (obj) => JSON.stringify(obj, null, 2) + '\n';
// Only the identities of applicable empty cells are needed by the detail UI.
// Values and conflict flags continue to come from the shared field resolver.
const gaps = {};
const labels = {};
for (const row of unresolved) {
  if (row.currentValue != null || row.fieldName === 'reference_price') continue;
  labels[row.fieldName] = [row.fieldLabel, row.specificationGroup];
  (gaps[row.vehicleId + '/' + row.variantId] ||= []).push(row.fieldName);
}
fs.writeFileSync(
  'data/spec-gaps.js',
  '// Generated by scripts/integrate-specs.cjs. No specification values.\n' +
    'export const gapFields = ' + JSON.stringify(labels, null, 2) + ';\n' +
    'export const gaps = ' + JSON.stringify(gaps, null, 2) + ';\n',
);
fs.writeFileSync(auditFile, json(report));
fs.writeFileSync(
  'research/vinfast_remaining_missing_specs.json',
  json(remaining),
);
require('./apply-v3.cjs')(research);
require('./apply-v4.cjs')(research);
const { research: existingResearch } = require('../data/spec-research.js');
for (const [model, variants] of Object.entries(research)) {
  for (const [variant, record] of Object.entries(variants)) {
    const workbook = existingResearch[model]?.[variant]?.workbook;
    if (workbook) record.workbook = workbook;
  }
}
fs.writeFileSync(
  'data/spec-research.js',
  '// Generated by scripts/integrate-specs.cjs. Sources and notes in research/vinfast_spec_integration.json.\nexport const research = ' +
    JSON.stringify(research, null, 2) +
    ';\n',
);
console.log(summary, counts);
