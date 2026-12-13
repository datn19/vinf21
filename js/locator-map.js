import { localURL } from './routes.js';

const colors = {
  car: '#2563EB',
  scooter: '#9333EA',
  service: '#EA580C',
  charge: '#059669',
  swap: '#0891B2',
};
const icons = {
  car: 'M3 15V10L6 5H18L21 10V17H3ZM5 10H19M7 13H8M16 13H17M5 18V20M19 18V20',
  scooter:
    'M8 17A3 3 0 1 1 2 17A3 3 0 1 1 8 17M22 17A3 3 0 1 1 16 17A3 3 0 1 1 22 17M5 16L8 10H3M7 16H14L17 10L15 5H12M17 10L19 16',
  service:
    'M14 4A6 6 0 0 0 8 12L3 17Q1 21 6 21L12 15A6 6 0 0 0 20 8L16 11L12 8Z',
  charge: 'M14 2L4 14H11L10 22L20 10H13Z',
  swap: 'M3 8H20L15 3M21 16H4L9 21',
};
function pin(kind, size = 36) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size * 2;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  ctx.fillStyle = colors[kind] || '#1d4ed8';
  ctx.strokeStyle = 'white';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 2, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
  ctx.translate(6, 6);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (kind) ctx.stroke(new Path2D(icons[kind]));
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}
function script(file) {
  return new Promise((resolve, reject) => {
    const node = document.createElement('script');
    node.src = localURL('assets/vendor/' + file + '.js');
    node.onload = resolve;
    node.onerror = reject;
    document.head.append(node);
  });
}

const collection = (features) => ({ type: 'FeatureCollection', features });
const point = (item, properties) => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [item.lng, item.lat] },
  properties,
});
export async function createMap(container, select, drag, failed) {
  await Promise.all([script('maplibre-gl'), script('pmtiles')]);
  const gl = window.maplibregl;
  const protocol = new window.pmtiles.Protocol();
  gl.addProtocol('pmtiles', protocol.tile);
  const map = new gl.Map({
    container,
    style: null,
    center: [106.8, 16],
    zoom: 4,
    renderWorldCopies: false,
    attributionControl: false,
    cooperativeGestures: false,
  });
  map.addControl(
    new gl.AttributionControl({
      compact: true,
      customAttribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> (ODbL) · <a href="https://maps.opengis.vn/">OpenGIS.VN</a>',
    }),
  );
  new ResizeObserver(() => map.resize()).observe(container);
  let points = collection([]),
    gps = collection([]),
    fallback = false,
    revision = 0,
    ready = false;
  function layers() {
    ready = true;
    for (const kind of Object.keys(colors))
      map.addImage('vf-' + kind, pin(kind), { pixelRatio: 2 });
    map.addSource('sites', {
      type: 'geojson',
      data: points,
      cluster: true,
      maxzoom: 22,
      clusterMaxZoom: 21,
      clusterRadius: 68,
    });
    map.addSource('position', { type: 'geojson', data: gps });
    map.addLayer({
      id: 'precision',
      type: 'circle',
      source: 'position',
      paint: {
        'circle-radius': [
          'interpolate',
          ['exponential', 2],
          ['zoom'],
          0,
          ['get', 'pixels'],
          22,
          ['*', 4194304, ['get', 'pixels']],
        ],
        'circle-color': '#4285F4',
        'circle-opacity': 0.16,
      },
    });
    map.addLayer({
      id: 'here',
      type: 'circle',
      source: 'position',
      paint: {
        'circle-radius': 7,
        'circle-color': '#4285F4',
        'circle-stroke-width': 2,
        'circle-stroke-color': 'white',
      },
    });
    map.addLayer({
      id: 'pins',
      type: 'symbol',
      source: 'sites',
      filter: ['!', ['has', 'point_count']],
      layout: {
        'icon-image': ['concat', 'vf-', ['get', 'kind']],
        'icon-size': ['interpolate', ['linear'], ['zoom'], 4, 0.74, 14, 1],
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    });
    // Keep the background and count in one symbol so tile transitions
    // cannot draw a new circle with an old (or missing) count.
    map.addImage('vf-group', pin(null, 56), { pixelRatio: 2 });
    map.addLayer({
      id: 'groups',
      type: 'symbol',
      source: 'sites',
      filter: ['has', 'point_count'],
      layout: {
        'icon-image': 'vf-group',
        'icon-size': [
          'interpolate',
          ['linear'],
          ['zoom'],
          4,
          ['step', ['get', 'point_count'], 0.6, 50, 0.73, 500, 0.85],
          14,
          ['step', ['get', 'point_count'], 0.73, 50, 0.88, 500, 1],
        ],
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
        'text-ignore-placement': true,
        'text-field': ['to-string', ['get', 'point_count']],
        'text-anchor': 'center',
        'text-justify': 'center',
        'text-size': ['interpolate', ['linear'], ['zoom'], 4, 11, 14, 13],
        'text-font': [fallback ? 'Noto Sans Regular' : 'Noto Sans Bold'],
        'text-allow-overlap': true,
      },
      paint: { 'text-color': '#fff' },
    });
  }
  map.on('style.load', layers);
  async function style(backup = false) {
    const rev = ++revision;
    fallback = backup;
    const dark = document.documentElement.dataset.theme === 'dark';
    const url = backup
      ? 'https://tiles.openfreemap.org/styles/' + (dark ? 'dark' : 'liberty')
      : 'https://maps.opengis.vn/styles/' +
        (dark ? 'style-osm-dark' : 'style-static') +
        '.json';
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(9000) });
      if (!response.ok) throw Error();
      const data = await response.json();
      if (rev !== revision) return;
      if (data.glyphs?.startsWith('/'))
        data.glyphs = new URL(url).origin + data.glyphs;
      // The live MVT endpoint sends conflicting CORS headers. Use the
      // provider's range-enabled archive for both colour schemes.
      if (!backup && data.sources.vietnam?.tiles) {
        data.sources.vietnam = {
          type: 'vector',
          url: 'pmtiles://https://maps.opengis.vn/pmtiles/vietnam.pmtiles',
        };
      }
      ready = false;
      map.setStyle(data, { diff: false });
    } catch {
      if (rev !== revision) return;
      if (!backup) style(true);
      else failed();
    }
  }
  map.on('error', (event) => {
    if (!fallback && ['vietnam', 'world'].includes(event.sourceId)) style(true);
  });
  style();
  window.addEventListener('themechange', () => style());
  map.on('dragend', drag);
  for (const layer of ['groups', 'pins']) {
    map.on(
      'mouseenter',
      layer,
      () => (map.getCanvas().style.cursor = 'pointer'),
    );
    map.on('mouseleave', layer, () => (map.getCanvas().style.cursor = ''));
  }
  // Hit testing follows the same priority as the visible layers.
  map.on('click', async (event) => {
    if (!ready) return;
    const [feature] = map.queryRenderedFeatures(event.point, {
      layers: ['groups', 'pins'],
    });
    if (!feature) return;
    if (feature.layer.id === 'pins') return select(feature.properties.id);
    const source = map.getSource('sites');
    const zoom = await source
      .getClusterExpansionZoom(feature.properties.cluster_id)
      .catch(() => null);
    if (zoom && source === map.getSource('sites'))
      map.easeTo({ center: feature.geometry.coordinates, zoom });
  });
  function reset() {
    map.fitBounds(
      [
        [101.8, 7.6],
        [114.5, 23.6],
      ],
      { padding: 18, duration: 0 },
    );
  }
  reset();
  return {
    map,
    reset,
    show(items) {
      points = collection(
        items
          .filter((x) => x.gps)
          .map((x) => point(x, { id: x.id, kind: x.kind })),
      );
      if (ready) map.getSource('sites').setData(points);
    },
    center(item, zoom = 16) {
      map.flyTo({ center: [item.lng, item.lat], zoom, duration: 650 });
    },
    locate(item) {
      const pixels =
        (item.accuracy * 512) /
        (40075017 * Math.cos((item.lat * Math.PI) / 180));
      gps = collection([point(item, { pixels })]);
      if (ready) map.getSource('position').setData(gps);
      this.center(item, 13);
    },
    fit(items) {
      const bounds = new gl.LngLatBounds();
      for (const x of items) if (x.gps) bounds.extend([x.lng, x.lat]);
      if (!bounds.isEmpty())
        map.fitBounds(bounds, { padding: 36, maxZoom: 15, duration: 500 });
    },
  };
}
