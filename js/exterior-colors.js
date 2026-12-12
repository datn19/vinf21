import { localURL } from './routes.js';
import { paintMasks } from '../data/paint-masks.js';
import { colorAuditDate } from '../data/exterior-colors.js';
import { studioImages } from '../data/vehicle-studio-images.js';

const images = new Map();
function loadImage(path) {
  if (!images.has(path)) {
    const image = new Image();
    image.src = localURL(path);
    images.set(
      path,
      image.decode().then(
        () => image,
        (error) => {
          images.delete(path);
          throw error;
        },
      ),
    );
  }
  return images.get(path);
}

export async function paintPreview(color) {
  const mask = paintMasks[color.mask];
  const original = await loadImage(mask.image);
  const canvas = document.createElement('canvas');
  canvas.width = original.naturalWidth;
  canvas.height = original.naturalHeight;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(original, 0, 0);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  const stencil = document.createElement('canvas');
  stencil.width = canvas.width;
  stencil.height = canvas.height;
  const pen = stencil.getContext('2d', { willReadFrequently: true });
  for (const [part, hex] of [
    ['body', color.hex],
    ['roof', color.roof || color.hex],
  ]) {
    pen.clearRect(0, 0, stencil.width, stencil.height);
    pen.save();
    pen.scale(canvas.width / mask.width, canvas.height / mask.height);
    pen.fill(new Path2D(mask[part]), 'evenodd');
    pen.restore();
    const coverage = pen.getImageData(0, 0, canvas.width, canvas.height).data;
    const rgb = [1, 3, 5].map((start) =>
      parseInt(hex.slice(start, start + 2), 16),
    );
    // Giữ độ sáng/bóng phản chiếu của ảnh gốc. Ngoài mặt nạ giữ nguyên từng pixel.
    for (let i = 0; i < pixels.data.length; i += 4) {
      if (!coverage[i + 3] || !pixels.data[i + 3]) continue;
      const amount = coverage[i + 3] / 255;
      const light =
        (pixels.data[i] + pixels.data[i + 1] + pixels.data[i + 2]) / 765;
      for (let channel = 0; channel < 3; channel++) {
        const shade = rgb[channel] * Math.min(1, light / 0.82);
        const reflection = Math.max(0, light - 0.82) * (255 - rgb[channel]) * 2;
        pixels.data[i + channel] =
          pixels.data[i + channel] * (1 - amount) +
          (shade + reflection) * amount;
      }
    }
  }
  context.putImageData(pixels, 0, 0);
  return canvas.toDataURL('image/png');
}

export function mountExteriorColors(root, config, palette, elements) {
  const showroom = root.hasAttribute('data-showroom-viewer');
  const oldStage = elements.stage;
  const stage = document.createElement('div');
  stage.className = 'exterior-stage';
  oldStage.replaceWith(stage);
  let picture = oldStage.querySelector('img') || document.createElement('img');
  picture.draggable = false;
  stage.hidden = !config.image;
  const sadie = config.id === 'sadie';
  const frame = sadie ? document.createElement('div') : stage;
  if (sadie) {
    frame.className = 'sadie-frame';
    stage.append(frame);
    picture.classList.toggle('sadie-compact', picture.naturalWidth === 587);
  }
  if (config.image) frame.append(picture);
  const swatches = document.createElement('div');
  swatches.className = 'swatches exterior-swatches';
  swatches.hidden = palette.colors.length === 0;
  if (elements.swatches) elements.swatches.replaceWith(swatches);
  else stage.after(swatches);
  const name = elements.name || document.createElement('p');
  if (!elements.name) swatches.after(name);
  name.dataset.colorName = '';
  const notice = document.createElement('p');
  notice.className = 'viewer-note exterior-status';
  notice.setAttribute('role', 'status');
  const scope = document.createElement('p');
  scope.className = 'viewer-note exterior-scope';
  if (palette.mediaReference) {
    const trim = document.createElement('span');
    trim.textContent = palette.scope;
    const limitation = document.createElement('span');
    limitation.textContent = palette.limitation;
    scope.append(trim, ' · ', limitation);
  } else {
    scope.textContent = palette.scope + ' ' + (palette.limitation || '');
  }
  const source = document.createElement('p');
  source.className = 'viewer-note exterior-source';
  source.append(`Đối chiếu ${palette.date || colorAuditDate}: `);
  palette.sources.forEach((url, index) => {
    if (index) source.append(' · ');
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = index ? `Nguồn VinFast ${index + 1}` : 'Nguồn VinFast';
    source.append(link);
  });
  if (showroom && config.image) name.after(notice);
  else name.after(notice, scope, source);
  const colorSource = document.createElement('a');
  if (palette.mediaReference) {
    colorSource.className = 'text-link';
    colorSource.target = '_blank';
    colorSource.rel = 'noopener noreferrer';
    colorSource.textContent = 'Xem ảnh màu tại VinFast';
    if (scope.isConnected) scope.after(colorSource);
    else notice.after(colorSource);
  }
  root.dataset.paletteStatus = palette.status;
  let ticket = 0;
  let fade = null;
  let outgoing = null;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  motion.addEventListener('change', () => {
    if (motion.matches) {
      fade?.finish();
      outgoing?.finish();
    }
  });
  async function present(src, alt, current) {
    if (sadie && fade) await fade.finished.catch(() => {});
    if (current !== ticket) return false;
    if (picture.src === src && picture.naturalWidth) {
      picture.alt = alt;
      return current === ticket;
    }
    const next = new Image();
    next.draggable = false;
    next.src = src;
    next.alt = alt;
    await next.decode();
    // Đợi lớp đang chuyển hoàn tất; kết quả tải cũ không được ghi đè lựa chọn mới.
    if (fade) await fade.finished.catch(() => {});
    if (current !== ticket) return false;
    const previous = picture;
    if (sadie) next.classList.toggle('sadie-compact', next.naturalWidth === 587);
    frame.append(next);
    if (previous.naturalWidth && previous.src !== src && !motion.matches) {
      const timing = {
        duration: sadie ? 275 : 300,
        easing: 'cubic-bezier(.22,.61,.36,1)',
      };
      if (sadie) {
        frame.classList.add('is-blending');
        outgoing = previous.animate([{ opacity: 1 }, { opacity: 0 }], timing);
      }
      fade = next.animate([{ opacity: 0 }, { opacity: 1 }], timing);
      await fade.finished.catch(() => {});
      if (sadie) {
        frame.classList.remove('is-blending');
        outgoing = null;
      }
      fade = null;
    }
    previous.remove();
    picture = next;
    return current === ticket;
  }
  const sourceReference = palette.reference || config.image;
  const reference = studioImages[sourceReference] || sourceReference;
  const previews = new Map();
  let deferredColor;
  const buttons = palette.colors.map((color, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.colorIndex = index;
    button.setAttribute('aria-label', color.name);
    button.setAttribute('aria-pressed', 'false');
    button.title = color.name;
    button.style.setProperty(
      '--swatch',
      color.roof
        ? `linear-gradient(135deg, ${color.hex} 50%, ${color.roof} 50%)`
        : color.hex,
    );
    button.append(document.createElement('span'));
    button.addEventListener('click', () => select(index));
    swatches.append(button);
    return button;
  });
  async function select(index) {
    const current = ++ticket;
    const color = palette.colors[index];
    const available = Boolean(color?.image || color?.mask);
    root.dataset.previewState = 'loading';
    stage.setAttribute('aria-busy', 'true');
    buttons.forEach((button, i) =>
      button.setAttribute('aria-pressed', String(i === index)),
    );
    name.textContent = color?.name || 'Ảnh xe tham chiếu';
    if (palette.mediaReference) {
      colorSource.href = color.imageSource;
      colorSource.hidden = showroom && available;
    }
    if (!reference) {
      root.dataset.selectedColor = String(index);
      root.dataset.previewState = 'unavailable';
      stage.setAttribute('aria-busy', 'false');
      notice.textContent = 'Chọn liên kết để xem ảnh chính thức của màu này.';
      return;
    }
    if (config.model?.paintFromSwatch && root.dataset.viewerMode === '3d') {
      deferredColor = index;
      stage.setAttribute('aria-busy', 'false');
      notice.textContent = 'Màu sơn 3D chỉ mang tính tham khảo.';
      return;
    }
    notice.textContent = 'Đang tải ảnh…';
    try {
      let src;
      if (color?.mask) {
        if (!previews.has(index)) {
          previews.set(index, paintPreview(color).catch((error) => {
            previews.delete(index);
            throw error;
          }));
        }
        src = await previews.get(index);
      } else {
        const source = studioImages[color?.image] || color?.image || reference;
        try {
          await loadImage(source);
          src = localURL(source);
        } catch (error) {
          if (!color?.imageSource || color.imageSource === source) throw error;
          await loadImage(color.imageSource);
          src = color.imageSource;
        }
      }
      if (current !== ticket) return;
      if (
        !(await present(
          src,
          `${config.name} — ${available ? color.name : 'ảnh tham chiếu gốc, chưa có ảnh màu đã chọn'}`,
          current,
        ))
      )
        return;
      root.dataset.previewState = color?.mask
        ? 'approximate'
        : available
          ? 'original'
          : 'unavailable';
      notice.textContent = color?.mask
        ? 'Mô phỏng màu sơn gần đúng trên ảnh tham chiếu; không phải màu sơn xuất xưởng chính xác.'
        : available
          ? 'Ảnh màu chính thức để tham khảo; màu hiển thị có thể khác thực tế.'
          : palette.mediaReference
            ? 'Chọn liên kết để xem ảnh chính thức của màu này.'
            : 'Chưa có bản xem trước đáng tin cậy cho màu này. Đang giữ ảnh gốc tham chiếu, không phải màu vừa chọn.';
      if (!palette.colors.length)
        notice.textContent =
          'Chưa xác minh được bảng màu ngoại thất tiêu chuẩn. Hiển thị ảnh gốc, chưa hỗ trợ chọn màu.';
      root.dataset.selectedColor = String(index);
    } catch {
      if (current !== ticket) return;
      if (palette.mediaReference) colorSource.hidden = false;
      root.dataset.previewState = 'unavailable';
      root.dataset.selectedColor = String(index);
      if (!picture.naturalWidth) {
        await present(
          localURL(reference),
          `${config.name} — ảnh gốc tham chiếu`,
          current,
        ).catch(() => {});
      }
      notice.textContent =
        'Không tải được bản xem trước. Giữ ảnh đang hiển thị; màu đã chọn chưa được mô phỏng.';
    } finally {
      if (current === ticket) {
        picture.style.visibility = '';
        stage.setAttribute('aria-busy', 'false');
      }
    }
  }
  if (config.model?.paintFromSwatch) {
    root.addEventListener('vehicle-view-mode', () => {
      if (root.dataset.viewerMode === '2d' && deferredColor !== undefined) {
        const index = deferredColor;
        deferredColor = undefined;
        select(index);
      }
    });
  }
  select(Math.max(0, palette.colors.findIndex((color) => color.image || color.mask)));
  return { stage, swatches, name };
}
