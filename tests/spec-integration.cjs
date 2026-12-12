const assert = require('node:assert/strict');
const audit = require('../research/vinfast_spec_integration.json');
const remaining = require('../research/vinfast_remaining_missing_specs.json');
const { research } = require('../data/spec-research.js');
const { products } = require('../data/products.js');
const {
  vehicleSpecifications: models,
  canonicalFields,
  getSpecificationFields,
  comparisonStatus,
  specificationGroupOrder,
  specificationStatus,
} = require('../data/vehicle-specifications.js');

const key = (x) => [x.vehicleId, x.variantId, x.fieldName].join('/');
const missing = new Map(remaining.records.map((x) => [key(x), x]));
assert.equal(missing.size, remaining.records.length);
assert.deepEqual(audit.summary, remaining.summary);
assert.equal(audit.records.length, 674 + 93 + 153 + 44);
assert.deepEqual(
  new Set(products.map((p) => p.detailPath || p.id)),
  new Set(models.map((m) => m.id)),
);
const changes = new Map(audit.changes.map((c) => [c.key, c]));
const imports = new Set();
const paths = new Set();
const totals = {};
const matrix = new Map();
for (const model of models)
  model.variants.forEach((variant, i) => {
    const path = model.id + '/' + variant.id;
    assert(!paths.has(path), path);
    paths.add(path);
    const base = canonicalFields(model, i);
    // These checks replay the frozen V1/V2 audit before the Markdown supplement.
    const fields = getSpecificationFields(model, i).filter(f => !f.supplied);
    const map = new Map(fields.map((f) => [f.id, f]));
    matrix.set(path, map);
    assert.equal(map.size, fields.length, path);
    assert.equal(new Set(fields.map((f) => f.label)).size, fields.length, path);
    for (const [id, f] of base) {
      const change = changes.get(path + '/' + id);
      if (change) assert.equal(change.original, f.value);
      assert.equal(
        map.get(id).value,
        change?.replacement ?? f.value,
        path + '/' + id,
      );
    }
    const { rows, statuses } = research[model.id][variant.id];
    for (const [id, label, group, value, source] of rows) {
      const k = path + '/' + id;
      assert(!imports.has(k), k);
      imports.add(k);
      assert.match(id, /^[a-z0-9_]+$/);
      assert(label && specificationGroupOrder.includes(group), k);
      assert.match(source, /^https:\/\//);
      assert.equal(map.get(id).value, value, k);
      assert.doesNotMatch(
        value,
        /undefined|NaN| vs |\b(kg|mm|kW|W|km|giây|L)\s+\1\b/,
      );
      if (/^power_|^charger_power/.test(id))
        assert.match(value, /\b(k?W|HP)\b/);
      if (/^acceleration_/.test(id)) {
        assert.match(value, /giây/);
        const speed = parseInt(map.get('top_speed')?.value);
        if (Number.isFinite(speed))
          assert(speed >= Number(id.split('_')[1]), k);
      }
      if (/^(curb_weight|gross_weight|payload)$/.test(id))
        assert.match(value, /kg/);
      if (/^range_/.test(id)) assert.match(value, /km/);
      if (id === 'range_wltp') assert.match(value, /WLTP/);
      if (id === 'range_nedc') assert.doesNotMatch(value, /WLTP/);
    }
    const scope = new Set([
      ...map.keys(),
      ...Object.keys(statuses),
      ...remaining.records
        .filter((x) => x.vehicleId + '/' + x.variantId === path)
        .map((x) => x.fieldName),
    ]);
    if (!model.historical) scope.add('reference_price');
    const counts = {};
    for (const id of scope) {
      const k = path + '/' + id;
      const field = map.get(id);
      const value = id === 'reference_price' ? variant.price : field?.value;
      const status = comparisonStatus(model, variant, id, field?.group, value);
      if (field) assert.equal(field.status, status, k);
      if (status === 'not_applicable') {
        assert.equal(value ?? null, null, k);
        assert(
          !model.historical ||
            ['battery_warranty', 'phanh_tai_sinh'].includes(id),
          k,
        );
        assert(
          id !== 'tieu_thu_nhien_lieu_ket_hop' ||
            (!model.historical && model.id !== 'vf-wild'),
        );
      }
      if (['conflicted', 'unverified', 'mapping_error'].includes(status)) {
        const entry = missing.get(k);
        assert(
          entry?.fieldLabel &&
            entry.missingReason &&
            entry.previousSources.length &&
            entry.researchNotes.length,
          k,
        );
        assert.equal(entry.status, status, k);
        assert.equal(entry.currentValue, value ?? null, k);
      } else assert(!missing.has(k), k);
      const prior = status === 'optional' ? 'verified' : status;
      counts[prior] = (counts[prior] || 0) + 1;
      totals[prior] = (totals[prior] || 0) + 1;
    }
    assert.deepEqual(counts, audit.byVariant[path].after, path);
  });
assert.deepEqual(totals, audit.summary.after);
assert.equal(paths.size, audit.baseline.variants);
for (const record of audit.records) {
  assert(paths.has(record.key.split('/').slice(0, 2).join('/')), record.key);
  if (['accepted', 'corrected'].includes(record.decision))
    assert(imports.has(record.key), record.key);
}
assert.equal(specificationStatus(null), 'unverified');
assert.equal(specificationStatus(false), 'not_equipped');
assert.equal(specificationStatus(0), 'verified');
const get = (path, id) => matrix.get(path).get(id)?.value;
assert.equal(get('vf8-new/reference', 'battery_usable'), '60,13 kWh');
assert.equal(get('vf8/eco', 'battery_usable'), '87,7 kWh');
assert.equal(get('vf8/eco', 'surround_camera'), 'Có');
assert.equal(get('vf8/eco', 'range_wltp'), undefined);
assert.equal(get('vf5-green/green', 'power_peak'), '72 kW');
assert.equal(get('vf5/reference', 'power_peak'), '100 kW');
assert.equal(get('vf5-green/green', 'tro_ly_ao'), 'Không');
assert.equal(get('vf5-green/green', 'cargo_front'), undefined);
assert.equal(get('vf2/reference', 'den_pha'), 'LED');
assert.equal(get('ebus/reference', 'seats'), undefined);
assert.equal(get('evo-grand-premia/reference', 'hsa'), undefined);
assert.equal(get('drgnfly/reference', 'battery_usable'), undefined);
assert.equal(get('vf7/awd', 'cargo_folded'), undefined);
assert.equal(get('vf3/eco', 'turning_radius'), '4,5 m');
assert.equal(get('vf3/eco', 'rear_camera'), undefined);
console.log(
  'PASS',
  models.length,
  'models',
  paths.size,
  'variants',
  imports.size,
  'sourced rows',
  totals,
);
