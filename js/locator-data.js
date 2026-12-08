import { localURL } from './routes.js';

function isSourceURL(value) {
  if (typeof value !== 'string') return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function validateLocations(locations) {
  const ids = new Set();
  if (!Array.isArray(locations))
    throw new Error('Danh sách địa điểm không hợp lệ.');
  for (const location of locations) {
    if (
      !location ||
      !['id', 'name', 'category', 'province'].every(
        (key) => typeof location[key] === 'string' && location[key].trim(),
      ) ||
      !/^[a-z0-9-]+$/.test(location.id) ||
      ids.has(location.id) ||
      !isSourceURL(location.source) ||
      (location.addressSource && !isSourceURL(location.addressSource))
    ) {
      throw new Error('Bản ghi địa điểm không hợp lệ hoặc trùng ID.');
    }
    ids.add(location.id);
  }
  return locations;
}

export async function loadLocatorData(signal) {
  try {
    const response = await fetch(localURL('data/locator-public.json'), {
      signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (data?.version !== 1)
      throw new Error('Phiên bản dữ liệu không được hỗ trợ.');
    return { locations: validateLocations(data.locations), fallback: false };
  } catch (error) {
    if (signal?.aborted) throw error;
    const { locatorLocations } = await import('../data/locator-locations.js');
    return { locations: validateLocations(locatorLocations), fallback: true };
  }
}
