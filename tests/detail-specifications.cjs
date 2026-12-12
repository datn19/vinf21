const assert = require('node:assert/strict');
const fs = require('node:fs');
globalThis.location = { hostname: '127.0.0.1' };
const { vehicleViewers } = require('../data/vehicle-viewers.js');
const {
  vehicleSpecifications: models,
  getSpecificationFields,
  comparisonStatus,
} = require('../data/vehicle-specifications.js');
const { detailSpecifications } = require('../data/detail-specifications.js');
const { records } = require('../research/vinfast_remaining_missing_specs.json');
const { studioImages } = require('../data/vehicle-studio-images.js');
const languages = ['data/english', 'locales/fr', 'locales/de'].map((f) =>
  require('../' + f + '.json'),
);
let variants = 0,
  total = 0,
  gaps = 0,
  panels = 0;
assert.deepEqual(
  new Set(models.map((x) => x.id)),
  new Set(vehicleViewers.map((x) => x.id)),
);
for (const viewer of vehicleViewers) {
  assert(
    fs
      .readFileSync(viewer.route.split('?')[0], 'utf8')
      .includes('vehicle-detail.js'),
  );
  assert(fs.existsSync(studioImages[viewer.image] || viewer.image), viewer.id);
  const model = models.find((m) => m.id === viewer.id);
  model.variants.forEach((variant, i) => {
    variants++;
    const { dimensions, panels: groups } = detailSpecifications(model, i);
    assert(dimensions.length && groups.length, model.id);
    panels += groups.length;
    const rows = [...dimensions, ...groups.flatMap((g) => g.items)];
    const map = new Map(rows.map((row) => [row.id, row]));
    assert.equal(map.size, rows.length);
    const comparison = getSpecificationFields(model, i);
    total += comparison.length;
    for (const field of comparison) assert.deepEqual(map.get(field.id), field);
    const empty = records.filter(
      (r) =>
        r.vehicleId === model.id &&
        r.variantId === variant.id &&
        r.currentValue == null &&
        r.fieldName !== 'reference_price',
    );
    for (const f of comparison.filter((f) => f.supplied))
      assert(f.value && f.value !== '—');
    for (let j = empty.length - 1; j >= 0; j--)
      if (comparison.some((f) => f.id === empty[j].fieldName))
        empty.splice(j, 1);
    gaps += empty.length;
    assert.equal(map.size, comparison.length + empty.length);
    for (const row of rows)
      assert.equal(
        row.status,
        comparisonStatus(model, variant, row.id, row.group, row.value),
      );
    for (const row of empty)
      assert.equal(map.get(row.fieldName).status, row.status);
    for (const group of groups) {
      assert(group.items.length);
      for (const lang of languages) assert(lang[group.title], group.title);
      if (model.historical) assert.notEqual(group.key, 'energy');
      if (group.key === 'warranty')
        assert(group.items.every((f) => f.id.endsWith('_warranty')));
      if (group.key === 'fuel') assert(model.historical);
    }
    for (const f of rows.filter((f) => f.id.endsWith('_warranty')))
      assert(groups.find((g) => g.key === 'warranty').items.includes(f));
  });
}
console.log({ routes: vehicleViewers.length, variants, panels, total, gaps });
