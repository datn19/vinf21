const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

async function main() {
  const { locatorLocations } = await import('../data/locator-locations.js');
  // Metadata phục vụ kiểm kê vẫn nằm ở nguồn gốc. Trang web chỉ tải trường cần dùng.
  const fields = [
    'id',
    'name',
    'category',
    'province',
    'ward',
    'lat',
    'lng',
    'coordinateStatus',
    'address',
    'addressConfidence',
    'verifiedAddress',
    'reportedAddress',
    'approximateAddress',
    'directionsAddress',
    'directionsAddressStatus',
    'addressSource',
    'addressVerifiedDate',
    'source',
    'sourceLabel',
    'verifiedDate',
    'license',
    'note',
    'phone',
    'openingHours',
  ];
  const records = locatorLocations.map((item) => {
    const record = Object.fromEntries(fields.map((key) => [key, item[key]]));
    record.originalOsmTags = Object.fromEntries(
      Object.entries(item.originalOsmTags || {}).filter(([key]) =>
        /^socket:[^:]+(:output)?$/.test(key),
      ),
    );
    record.verificationIssues = item.verificationIssues?.filter(
      (issue) => issue.field === 'historicalWard',
    );
    return JSON.stringify(record);
  });
  const json = `{"version":1,"locations":[\n${records.join(',\n')}\n]}\n`;
  const file = join(__dirname, '..', 'data', 'locator-public.json');
  if (process.argv.includes('--check')) {
    if (readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== json)
      throw new Error('Chạy npm run locator:export để đồng bộ dữ liệu.');
  } else writeFileSync(file, json, 'utf8');
  console.log(
    `${records.length} bản ghi locator · ${Buffer.byteLength(json)} bytes`,
  );
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
