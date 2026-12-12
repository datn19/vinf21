const assert = require('node:assert/strict');
(async () => {
  const {
    vehicleSpecifications: models,
    getSpecificationFields: fields,
    specificationField: field,
  } = await import('../data/vehicle-specifications.js');
  for (const label of [
    'Công suất tối đa',
    'Công suất cực đại',
    'Maximum power',
  ])
    assert.equal(field(label, '100 kW').id, 'power_peak');
  assert.notEqual(
    field('Công suất danh định', '100 W').id,
    field('Công suất tối đa', '200 W').id,
  );
  assert.notEqual(
    field('Pin khả dụng', '60 kWh').id,
    field('Tổng dung lượng pin', '65 kWh').id,
  );
  assert.notEqual(
    field('Quãng đường NEDC', '400 km').id,
    field('Quãng đường WLTP', '400 km').id,
  );
  assert.notEqual(
    field('Quãng đường với 1 pin', '80 km').id,
    field('Quãng đường với 2 pin', '150 km').id,
  );
  assert.equal(field('Cổng sạc', 'USB').id, 'usb');
  assert.equal(field('Sạc DC', '80 kW').id, 'charge_dc');
  assert.equal(
    field('Phanh trước / sau', 'Đĩa / cơ').id,
    field('Phanh', 'đĩa trước/cơ sau').id,
  );
  assert.equal(
    field('Giảm xóc', 'Thủy lực').id,
    field('Treo trước / sau', 'Ống lồng / đôi').id,
  );
  assert.notEqual(
    field('Cốp khi lắp 2 pin', '12 L').id,
    field('Cốp', '20 L').id,
  );
  let variants = 0;
  assert.notEqual(
    field('Kích thước khoang hàng', '').id,
    field('Dài × rộng × cao', '').id,
  );
  assert.notEqual(
    field('Bán kính quay vòng', '').id,
    field('Đường kính quay đầu', '').id,
  );
  assert.equal(
    field('Trọng lượng không tải', '').id,
    field('Khối lượng không tải', '').id,
  );
  assert.notEqual(
    field('Khối lượng không tải', '').id,
    field('Khối lượng toàn bộ', '').id,
  );
  assert.equal(field('Khoảng cách trục bánh trước - sau', '').id, 'wheelbase');
  assert.equal(field('Hệ thống chống bó cứng phanh (ABS)', 'Có').id, 'abs');
  assert.notEqual(
    field('Khoang hành lý khi gập ghế sau', '285 L').id,
    field('Khoang hành lý sau', '36 L').id,
  );
  for (const model of models)
    for (let i = 0; i < model.variants.length; i++) {
      const data = fields(model, i);
      assert.ok(data.length > 0);
      assert.equal(data.length, new Set(data.map((x) => x.id)).size);
      for (const x of data) {
        assert.ok(x.value);
        if (!x.supplied) assert.match(x.source, /^https:\/\//);
        assert.ok(x.group);
        assert.equal(x.variant, model.variants[i].id);
      }
      variants++;
    }
  for (const id of ['lux-a', 'lux-sa']) {
    const model = models.find((x) => x.id === id);
    assert.equal(model.variants.length, 2);
    assert.notEqual(
      fields(model, 0).find((x) => x.id === 'tieu_thu_nhien_lieu_ket_hop')
        .value,
      fields(model, 1).find((x) => x.id === 'tieu_thu_nhien_lieu_ket_hop')
        .value,
    );
  }
  const spec = (model, fieldId, trim = 0) =>
    fields(
      models.find(({ id }) => id === model),
      trim,
    ).find(({ id }) => id === fieldId);
  assert.equal(spec('vf3', 'wheelbase').value, '2.075 mm');
  assert.match(spec('vf3', 'rear_camera', 1).source, /20261202/);
  assert.equal(spec('vf3', 'rear_camera').status, 'not_equipped');
  assert.equal(spec('vf7', 'cargo_rear').value, '537 L');
  assert.equal(spec('vf7', 'cargo_rear', 1), undefined);
  assert.equal(spec('herio-green', 'tires').value, '195/60 R16');
  assert.equal(spec('ec-van', 'tcs').value, 'Có');
  assert.equal(spec('vf-wild', 'top_speed').status, 'not_announced');
  assert.equal(spec('feliz-ii', 'ung_dung').status, 'optional');
  assert.equal(spec('vf8', 'den_suong_mu_truoc').value, 'Không');
  assert.equal(spec('vf8-new', 'charge_time_10_70').value, 'Dưới 30 phút');
  assert.equal(spec('vf-mpv7', 'curb_weight').value, '1.875 kg');
  assert.equal(spec('vf5', 'cargo_folded').value, '1.015 L');
  assert.match(spec('feliz-ii', 'payload').source, /OWNER_MANUAL/);
  assert.equal(spec('vf9', 'passenger_display', 1).value, '8 inch');
  assert.equal(spec('ebus', 'range_nedc').value, 'Tới 340 km (NEDC)');
  assert.equal(spec('evo-grand', 'battery_swap').value, 'Không');
  assert.equal(spec('evo-grand-lite', 'charger_power').value, '210 W');
  assert.equal(spec('evo-grand', 'charger_power').value, '400 W');
  assert.equal(spec('vf7', 'tui_khi', 2).value, '7');
  assert.equal(spec('vf7', 'tui_khi', 1).value, '7');
  const fixture = {
    source: 'https://example.com/',
    variants: [{ id: 'test', rows: [], quick: [] }],
    groups: [
      {
        rows: [
          ['Số chỗ', 0],
          ['Đổi pin', false],
          ['Chiều dài cơ sở', '—'],
          ['Tải trọng', '300 kg'],
        ],
      },
      {
        fillOnly: true,
        rows: [
          ['Số chỗ', 4],
          ['Đổi pin', 'Có'],
          ['Chiều dài cơ sở', '2.000 mm'],
          ['Tải trọng', '400 kg'],
        ],
      },
    ],
  };
  const fixtureFields = Object.fromEntries(
    fields(fixture).map(({ id, value }) => [id, value]),
  );
  assert.deepEqual(fixtureFields, {
    seats: 0,
    battery_swap: false,
    wheelbase: '2.000 mm',
    payload: '300 kg',
  });
  console.log(
    `PASS ${models.length} models / ${variants} configurations; aliases, units, distinct measurements and provenance`,
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
