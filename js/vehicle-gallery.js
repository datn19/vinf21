import { localURL } from './routes.js';

const UI = {
  vi: {
    eyebrow: 'Thư viện hình ảnh',
    viewAll: 'Xem tất cả ảnh',
    closeGallery: 'Đóng thư viện hình ảnh',
    closeLightbox: 'Đóng xem ảnh chi tiết',
    prev: 'Ảnh trước',
    next: 'Ảnh tiếp theo',
    zoomIn: 'Phóng to',
    zoomOut: 'Thu nhỏ',
    zoomReset: 'Đặt lại tỷ lệ 100%',
    filterLabel: 'Lọc theo danh mục',
    photoCount: (n) => `${n} hình ảnh`,
    filteredCount: (n, total) => `${n} / ${total} hình ảnh`,
    openPhoto: (i, total, title) =>
      `Xem ảnh ${i}/${total}${title ? ': ' + title : ''}`,
    categories: {
      all: 'Tất cả ảnh',
      exterior: 'Ngoại thất',
      interior: 'Nội thất',
      cockpit: 'Khoang lái',
      cargo: 'Khoang hành lý',
      powertrain: 'Động cơ',
      battery: 'Pin và sạc',
      details: 'Chi tiết trang bị',
      real: 'Ảnh thực tế',
    },
  },
  en: {
    eyebrow: 'Photo Gallery',
    viewAll: 'View all photos',
    closeGallery: 'Close photo gallery',
    closeLightbox: 'Close image viewer',
    prev: 'Previous photo',
    next: 'Next photo',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    zoomReset: 'Reset zoom to 100%',
    filterLabel: 'Filter by category',
    photoCount: (n) => `${n} ${n === 1 ? 'photo' : 'photos'}`,
    filteredCount: (n, total) => `${n} / ${total} photos`,
    openPhoto: (i, total, title) =>
      `View photo ${i}/${total}${title ? ': ' + title : ''}`,
    categories: {
      all: 'All photos',
      exterior: 'Exterior',
      interior: 'Interior',
      cockpit: 'Cockpit',
      cargo: 'Luggage & Storage',
      powertrain: 'Powertrain',
      battery: 'Battery & Charging',
      details: 'Equipment Details',
      real: 'Real-world',
    },
  },
  fr: {
    eyebrow: 'Galerie photos',
    viewAll: 'Voir toutes les photos',
    closeGallery: 'Fermer la galerie photos',
    closeLightbox: 'Fermer la visionneuse',
    prev: 'Photo précédente',
    next: 'Photo suivante',
    zoomIn: 'Zoomer',
    zoomOut: 'Dézoomer',
    zoomReset: 'Réinitialiser le zoom à 100 %',
    filterLabel: 'Filtrer par catégorie',
    photoCount: (n) => `${n} ${n === 1 ? 'photo' : 'photos'}`,
    filteredCount: (n, total) => `${n} / ${total} photos`,
    openPhoto: (i, total, title) =>
      `Voir la photo ${i}/${total}${title ? ' : ' + title : ''}`,
    categories: {
      all: 'Toutes les photos',
      exterior: 'Extérieur',
      interior: 'Intérieur',
      cockpit: 'Poste de conduite',
      cargo: 'Coffre et rangements',
      powertrain: 'Motorisation',
      battery: 'Batterie et recharge',
      details: "Détails d'équipement",
      real: 'En situation réelle',
    },
  },
  de: {
    eyebrow: 'Bildergalerie',
    viewAll: 'Alle Fotos ansehen',
    closeGallery: 'Bildergalerie schließen',
    closeLightbox: 'Bildansicht schließen',
    prev: 'Vorheriges Foto',
    next: 'Nächstes Foto',
    zoomIn: 'Vergrößern',
    zoomOut: 'Verkleinern',
    zoomReset: 'Zoom auf 100 % zurücksetzen',
    filterLabel: 'Nach Kategorie filtern',
    photoCount: (n) => `${n} ${n === 1 ? 'Foto' : 'Fotos'}`,
    filteredCount: (n, total) => `${n} / ${total} Fotos`,
    openPhoto: (i, total, title) =>
      `Foto ${i}/${total} ansehen${title ? ': ' + title : ''}`,
    categories: {
      all: 'Alle Fotos',
      exterior: 'Exterieur',
      interior: 'Interieur',
      cockpit: 'Cockpit',
      cargo: 'Kofferraum & Stauraum',
      powertrain: 'Antrieb',
      battery: 'Batterie & Laden',
      details: 'Ausstattungsdetails',
      real: 'Praxisansichten',
    },
  },
};

const CATEGORY_ORDER = [
  'exterior',
  'interior',
  'cockpit',
  'cargo',
  'powertrain',
  'battery',
  'details',
  'real',
];

const getLang = () => {
  const code = (document.documentElement.lang || 'vi').slice(0, 2).toLowerCase();
  return UI[code] ? code : 'vi';
};

const pickText = (field, lang) => {
  if (!field) return '';
  if (typeof field === 'string') return field;
  return field[lang] || field.vi || field.en || '';
};

const pad2 = (n) => String(n).padStart(2, '0');

const icons = {
  arrowUpRight:
    '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close:
    '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M18 6 6 18M6 6l12 12" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>',
  prev:
    '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  next:
    '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

function el(tag, className = '', attrs = {}) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  }
  return node;
}

function removeLegacyCarousels(main) {
  const sliders = [...main.querySelectorAll('[data-slider]')];
  let anchor = null;
  let replaceAnchor = false;
  for (const slider of sliders) {
    const section = slider.closest('section');
    const standalone =
      section &&
      section.parentElement === main &&
      !section.querySelector(
        '.detail-feature-images, .detail-features, .detail-intro, table, dl, .button, a.button, [data-vehicle-viewer], [data-vehicle-technical], [data-vehicle-summary]',
      );
    if (!anchor && section && section.parentElement === main) {
      anchor = section;
      replaceAnchor = Boolean(standalone);
    }
    if (standalone && section !== anchor) {
      section.remove();
    } else if (!standalone) {
      slider.remove();
    }
  }
  return { anchor, replaceAnchor };
}

function lockPageScroll() {
  const scrollY = window.scrollY;
  document.documentElement.dataset.egScrollY = String(scrollY);
  document.body.style.top = `-${scrollY}px`;
  document.documentElement.classList.add('eg-scroll-lock');
}

function unlockPageScroll() {
  if (!document.documentElement.classList.contains('eg-scroll-lock')) return;
  const scrollY = Number(document.documentElement.dataset.egScrollY || 0);
  document.documentElement.classList.remove('eg-scroll-lock');
  document.body.style.top = '';
  delete document.documentElement.dataset.egScrollY;
  window.scrollTo({ top: scrollY, behavior: 'instant' });
}

export async function mountVehicleGallery(main, config) {
  if (!main || !config?.id) return;
  let manifest;
  try {
    const response = await fetch(
      localURL(`data/galleries/${encodeURIComponent(config.id)}.json`),
    );
    if (!response.ok) return;
    manifest = await response.json();
  } catch {
    return;
  }
  const items = Array.isArray(manifest?.items) ? manifest.items : [];
  if (!items.length) return;

  const { anchor, replaceAnchor } = removeLegacyCarousels(main);
  const vehicleName = manifest.vehicleName || config.name;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const preloaded = new Set();

  function preloadFull(item) {
    if (!item?.src || preloaded.has(item.src)) return;
    preloaded.add(item.src);
    const img = new Image();
    img.decoding = 'async';
    img.src = localURL(item.src);
  }

  // Pick up to 3 diverse preview photos (prefer hero exterior + interior/cockpit + detail)
  const previewIndices = [];
  const preferOrder = ['exterior', 'interior', 'cockpit', 'details', 'cargo', 'battery', 'powertrain'];
  for (const cat of preferOrder) {
    if (previewIndices.length >= 3) break;
    const idx = items.findIndex(
      (item, i) => item.category === cat && !previewIndices.includes(i),
    );
    if (idx >= 0) previewIndices.push(idx);
  }
  for (let i = 0; i < items.length && previewIndices.length < 3; i++) {
    if (!previewIndices.includes(i)) previewIndices.push(i);
  }

  // Build Editorial Gallery section
  const section = el('section', 'container editorial-gallery', {
    'data-vehicle-gallery': config.id,
    'aria-labelledby': `eg-heading-${config.id}`,
    translate: 'no',
  });

  const header = el('header', 'eg-header');
  const eyebrow = el('p', 'eg-eyebrow');
  const heading = el('h2', 'eg-title', { id: `eg-heading-${config.id}` });
  heading.textContent = vehicleName;
  header.append(eyebrow, heading);

  const grid = el('div', 'eg-grid', {
    'data-eg-preview-count': previewIndices.length,
  });

  const previewButtons = previewIndices.map((itemIndex, slot) => {
    const item = items[itemIndex];
    const btn = el(
      'button',
      slot === 0 ? 'eg-tile eg-tile-hero' : 'eg-tile eg-tile-sub',
      {
        type: 'button',
        'data-eg-preview': itemIndex,
      },
    );
    const img = el('img', '', {
      decoding: 'async',
      loading: 'lazy',
      width: item.width || (slot === 0 ? 1280 : 640),
      height: item.height || (slot === 0 ? 853 : 427),
    });
    img.dataset.src = localURL(slot === 0 ? item.src : item.thumb || item.src);
    btn.append(img);
    btn.addEventListener('click', () => openLightbox(items, itemIndex, btn));
    grid.append(btn);
    return { btn, img, itemIndex };
  });

  const footer = el('footer', 'eg-footer');
  const countEl = el('p', 'eg-count');
  const openAllBtn = el('button', 'eg-open-all', {
    type: 'button',
    'data-eg-open-all': '',
  });
  const openAllLabel = el('span');
  openAllBtn.append(openAllLabel);
  openAllBtn.insertAdjacentHTML('beforeend', icons.arrowUpRight);
  openAllBtn.addEventListener('click', () => openModal(openAllBtn));
  footer.append(countEl, openAllBtn);

  section.append(header, grid, footer);

  // Mount section cleanly
  if (anchor && replaceAnchor) {
    anchor.replaceWith(section);
  } else if (anchor) {
    anchor.before(section);
  } else {
    const tech = main.querySelector('[data-vehicle-technical]');
    if (tech) tech.after(section);
    else main.append(section);
  }

  // Lazy load only the 3 editorial preview images when section nears viewport
  const loadPreviewImages = () => {
    for (const { img } of previewButtons) {
      if (img.dataset.src && !img.src) {
        img.src = img.dataset.src;
        delete img.dataset.src;
      }
    }
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          loadPreviewImages();
          io.disconnect();
        }
      },
      { rootMargin: '280px 0px' },
    );
    io.observe(section);
  } else {
    loadPreviewImages();
  }

  // Available categories present in this vehicle's gallery
  const availableCategories = CATEGORY_ORDER.filter((cat) =>
    items.some((item) => item.category === cat),
  );

  // Shared modal & lightbox state
  let modal = null;
  let modalGrid = null;
  let modalTitle = null;
  let modalCount = null;
  let modalFilter = null;
  let modalCloseBtn = null;
  let modalOpen = false;
  let modalReturnFocus = null;
  let activeCategory = 'all';
  let filteredItems = items;

  let lightbox = null;
  let lbOpen = false;
  let lbItems = items;
  let lbIndex = 0;
  let lbReturnEl = null;
  let lbStage = null;
  let lbImgWrap = null;
  let lbImg = null;
  let lbCounter = null;
  let lbZoomLabel = null;
  let lbCaptionTitle = null;
  let lbCaptionVariant = null;
  let lbCaptionDesc = null;
  let lbThumbs = null;
  let lbPrevBtn = null;
  let lbNextBtn = null;
  let lbCloseBtn = null;
  let lbZoomInBtn = null;
  let lbZoomOutBtn = null;
  let lbZoomResetBtn = null;
  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let slideTicket = 0;
  let openFromModal = false;

  function renderLocalizedText() {
    const lang = getLang();
    const copy = UI[lang];
    eyebrow.textContent = copy.eyebrow;
    countEl.textContent = copy.photoCount(items.length);
    openAllLabel.textContent = copy.viewAll;
    for (const { btn, img, itemIndex } of previewButtons) {
      const item = items[itemIndex];
      const title = pickText(item.title, lang);
      img.alt = `${vehicleName} — ${title}`;
      btn.setAttribute(
        'aria-label',
        copy.openPhoto(itemIndex + 1, items.length, title),
      );
    }
    if (modal) {
      modalTitle.textContent = `${copy.eyebrow} — ${vehicleName}`;
      modalCloseBtn.setAttribute('aria-label', copy.closeGallery);
      modalFilter.setAttribute('aria-label', copy.filterLabel);
      for (const option of modalFilter.options) {
        const key = option.value;
        const count =
          key === 'all'
            ? items.length
            : items.filter((item) => item.category === key).length;
        option.textContent = `${copy.categories[key] || key} (${count})`;
      }
      updateModalCount();
      if (modalOpen) {
        const tileButtons = modalGrid.querySelectorAll('.eg-modal-tile');
        tileButtons.forEach((tile, idx) => {
          const item = filteredItems[idx];
          if (!item) return;
          const title = pickText(item.title, lang);
          const img = tile.querySelector('img');
          if (img) img.alt = `${vehicleName} — ${title}`;
          tile.setAttribute(
            'aria-label',
            copy.openPhoto(idx + 1, filteredItems.length, title),
          );
        });
      }
    }
    if (lightbox && lbOpen) {
      lbCloseBtn.setAttribute('aria-label', copy.closeLightbox);
      lbPrevBtn.setAttribute('aria-label', copy.prev);
      lbNextBtn.setAttribute('aria-label', copy.next);
      lbZoomInBtn.setAttribute('aria-label', copy.zoomIn);
      lbZoomOutBtn.setAttribute('aria-label', copy.zoomOut);
      lbZoomResetBtn.setAttribute('aria-label', copy.zoomReset);
      updateLightboxCaption();
    }
  }

  function updateModalCount() {
    if (!modalCount) return;
    const copy = UI[getLang()];
    modalCount.textContent =
      activeCategory === 'all'
        ? copy.photoCount(items.length)
        : copy.filteredCount(filteredItems.length, items.length);
  }

  function ensureModal() {
    if (modal) return;
    modal = el('div', 'eg-modal', {
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': `eg-modal-title-${config.id}`,
      translate: 'no',
      hidden: '',
    });
    const shell = el('div', 'eg-modal-shell');
    const bar = el('header', 'eg-modal-bar');
    const meta = el('div', 'eg-modal-meta');
    modalTitle = el('h2', 'eg-modal-title', {
      id: `eg-modal-title-${config.id}`,
    });
    modalCount = el('p', 'eg-modal-count');
    meta.append(modalTitle, modalCount);

    const actions = el('div', 'eg-modal-actions');
    modalFilter = el('select', 'eg-filter-select');
    for (const key of ['all', ...availableCategories]) {
      const opt = document.createElement('option');
      opt.value = key;
      modalFilter.append(opt);
    }
    modalFilter.addEventListener('change', () => {
      activeCategory = modalFilter.value;
      applyModalFilter();
    });

    modalCloseBtn = el('button', 'eg-icon-btn eg-modal-close', {
      type: 'button',
    });
    modalCloseBtn.innerHTML = icons.close;
    modalCloseBtn.addEventListener('click', () => closeModal());
    actions.append(modalFilter, modalCloseBtn);
    bar.append(meta, actions);

    const body = el('div', 'eg-modal-body');
    modalGrid = el('div', 'eg-modal-grid');
    body.append(modalGrid);
    shell.append(bar, body);
    modal.append(shell);
    document.body.append(modal);
    renderLocalizedText();
  }

  function renderModalTiles() {
    const lang = getLang();
    const copy = UI[lang];
    const frag = document.createDocumentFragment();
    filteredItems.forEach((item, idx) => {
      const btn = el('button', 'eg-modal-tile', {
        type: 'button',
        'data-eg-tile-index': idx,
        'data-eg-item-id': item.id,
      });
      const title = pickText(item.title, lang);
      btn.setAttribute(
        'aria-label',
        copy.openPhoto(idx + 1, filteredItems.length, title),
      );
      const img = el('img', '', {
        src: localURL(item.thumb || item.src),
        alt: `${vehicleName} — ${title}`,
        loading: 'lazy',
        decoding: 'async',
        width: 640,
        height: 427,
      });
      btn.append(img);
      btn.addEventListener('click', () => openLightbox(filteredItems, idx, btn));
      frag.append(btn);
    });
    modalGrid.replaceChildren(frag);
    updateModalCount();
  }

  function applyModalFilter() {
    const nextList =
      activeCategory === 'all'
        ? items
        : items.filter((item) => item.category === activeCategory);
    if (motion.matches) {
      filteredItems = nextList;
      renderModalTiles();
      return;
    }
    modalGrid.classList.add('is-filtering');
    setTimeout(() => {
      filteredItems = nextList;
      renderModalTiles();
      requestAnimationFrame(() => modalGrid.classList.remove('is-filtering'));
    }, 150);
  }

  function openModal(trigger) {
    ensureModal();
    if (modalOpen) return;
    modalOpen = true;
    modalReturnFocus = trigger || document.activeElement;
    activeCategory = 'all';
    modalFilter.value = 'all';
    filteredItems = items;
    renderLocalizedText();
    renderModalTiles();
    lockPageScroll();
    modal.hidden = false;
    modal.classList.remove('is-closing');
    requestAnimationFrame(() => modal.classList.add('is-open'));
    modalCloseBtn.focus({ preventScroll: true });
    document.addEventListener('keydown', onModalKeydown);
  }

  function closeModal() {
    if (!modalOpen || lbOpen) return;
    modalOpen = false;
    document.removeEventListener('keydown', onModalKeydown);
    const finish = () => {
      modal.hidden = true;
      modal.classList.remove('is-open', 'is-closing');
      unlockPageScroll();
      modalReturnFocus?.focus?.({ preventScroll: true });
    };
    if (motion.matches) {
      finish();
      return;
    }
    modal.classList.remove('is-open');
    modal.classList.add('is-closing');
    setTimeout(finish, 300);
  }

  function onModalKeydown(event) {
    if (lbOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
    }
  }

  // Lightbox
  function ensureLightbox() {
    if (lightbox) return;
    lightbox = el('div', 'eg-lightbox', {
      role: 'dialog',
      'aria-modal': 'true',
      'aria-label': vehicleName,
      translate: 'no',
      hidden: '',
    });

    const topbar = el('header', 'eg-lb-top');
    lbCounter = el('span', 'eg-lb-counter');
    const zoomGroup = el('div', 'eg-lb-zoom');
    lbZoomOutBtn = el('button', 'eg-icon-btn', { type: 'button' });
    lbZoomOutBtn.textContent = '−';
    lbZoomResetBtn = el('button', 'eg-zoom-readout', { type: 'button' });
    lbZoomLabel = lbZoomResetBtn;
    lbZoomInBtn = el('button', 'eg-icon-btn', { type: 'button' });
    lbZoomInBtn.textContent = '+';
    lbCloseBtn = el('button', 'eg-icon-btn eg-lb-close', { type: 'button' });
    lbCloseBtn.innerHTML = icons.close;
    zoomGroup.append(lbZoomOutBtn, lbZoomResetBtn, lbZoomInBtn, lbCloseBtn);
    topbar.append(lbCounter, zoomGroup);

    const stageRow = el('div', 'eg-lb-stage-row');
    lbPrevBtn = el('button', 'eg-lb-nav eg-lb-prev', { type: 'button' });
    lbPrevBtn.innerHTML = icons.prev;
    lbStage = el('div', 'eg-lb-stage');
    lbImgWrap = el('div', 'eg-lb-img-wrap');
    lbImg = el('img', 'eg-lb-img', { decoding: 'async', draggable: 'false' });
    lbImgWrap.append(lbImg);
    lbStage.append(lbImgWrap);
    lbNextBtn = el('button', 'eg-lb-nav eg-lb-next', { type: 'button' });
    lbNextBtn.innerHTML = icons.next;
    stageRow.append(lbPrevBtn, lbStage, lbNextBtn);

    const caption = el('div', 'eg-lb-caption');
    const capHead = el('div', 'eg-lb-caption-head');
    lbCaptionTitle = el('h3', 'eg-lb-caption-title');
    lbCaptionVariant = el('span', 'eg-lb-caption-variant');
    capHead.append(lbCaptionTitle, lbCaptionVariant);
    lbCaptionDesc = el('p', 'eg-lb-caption-desc');
    caption.append(capHead, lbCaptionDesc);

    lbThumbs = el('div', 'eg-lb-thumbs', { role: 'list' });

    lightbox.append(topbar, stageRow, caption, lbThumbs);
    document.body.append(lightbox);

    lbCloseBtn.addEventListener('click', () => closeLightbox());
    lbPrevBtn.addEventListener('click', () => stepLightbox(-1));
    lbNextBtn.addEventListener('click', () => stepLightbox(1));
    lbZoomInBtn.addEventListener('click', () => setZoom(zoom + 0.5));
    lbZoomOutBtn.addEventListener('click', () => setZoom(zoom - 0.5));
    lbZoomResetBtn.addEventListener('click', () => resetTransform());

    // Backdrop click closes lightbox
    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox || event.target === lbStage) {
        if (zoom === 1) closeLightbox();
      }
    });

    // Double-click zoom toggle
    lbImgWrap.addEventListener('dblclick', () => {
      if (zoom > 1) resetTransform();
      else setZoom(2);
    });

    // Wheel zoom
    lbStage.addEventListener(
      'wheel',
      (event) => {
        if (!lbOpen) return;
        if (event.ctrlKey || zoom > 1) {
          event.preventDefault();
          setZoom(zoom + (event.deltaY < 0 ? 0.25 : -0.25));
        }
      },
      { passive: false },
    );

    // Drag to pan (when zoomed) or swipe to navigate (when 1x)
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let originPanX = 0;
    let originPanY = 0;
    let dragging = false;

    lbStage.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || activeTouches.size > 1) return;
      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      originPanX = panX;
      originPanY = panY;
      dragging = true;
      lbStage.setPointerCapture(pointerId);
      lbStage.classList.toggle('is-grabbing', zoom > 1);
    });

    lbStage.addEventListener('pointermove', (event) => {
      if (!dragging || event.pointerId !== pointerId || activeTouches.size > 1)
        return;
      if (zoom > 1) {
        const dx = event.clientX - startX;
        const dy = event.clientY - startY;
        const maxPanX = (lbImg.clientWidth * (zoom - 1)) / 2;
        const maxPanY = (lbImg.clientHeight * (zoom - 1)) / 2;
        panX = Math.max(-maxPanX, Math.min(maxPanX, originPanX + dx));
        panY = Math.max(-maxPanY, Math.min(maxPanY, originPanY + dy));
        applyTransform();
      }
    });

    const endPointer = (event) => {
      if (!dragging || event.pointerId !== pointerId) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      dragging = false;
      pointerId = null;
      lbStage.classList.remove('is-grabbing');
      if (zoom === 1 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        stepLightbox(dx < 0 ? 1 : -1);
      }
    };
    lbStage.addEventListener('pointerup', endPointer);
    lbStage.addEventListener('pointercancel', endPointer);

    // Pinch-to-zoom on touch devices
    const activeTouches = new Map();
    let pinchStartDist = 0;
    let pinchStartZoom = 1;
    const touchDist = () => {
      const pts = [...activeTouches.values()];
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };
    lbStage.addEventListener(
      'touchstart',
      (event) => {
        for (const t of event.changedTouches)
          activeTouches.set(t.identifier, { x: t.clientX, y: t.clientY });
        if (activeTouches.size === 2) {
          dragging = false;
          pinchStartDist = touchDist();
          pinchStartZoom = zoom;
        }
      },
      { passive: true },
    );
    lbStage.addEventListener(
      'touchmove',
      (event) => {
        for (const t of event.changedTouches)
          activeTouches.set(t.identifier, { x: t.clientX, y: t.clientY });
        if (activeTouches.size === 2 && pinchStartDist > 0) {
          event.preventDefault();
          setZoom((pinchStartZoom * touchDist()) / pinchStartDist);
        }
      },
      { passive: false },
    );
    const clearTouch = (event) => {
      for (const t of event.changedTouches) activeTouches.delete(t.identifier);
      if (activeTouches.size < 2) pinchStartDist = 0;
    };
    lbStage.addEventListener('touchend', clearTouch, { passive: true });
    lbStage.addEventListener('touchcancel', clearTouch, { passive: true });
  }

  function applyTransform() {
    lbImg.style.transform = `translate3d(${panX}px, ${panY}px, 0) scale(${zoom})`;
    lbStage.classList.toggle('is-zoomed', zoom > 1);
    lbZoomLabel.textContent = `${Math.round(zoom * 100)}%`;
    lbZoomOutBtn.disabled = zoom <= 1;
    lbZoomInBtn.disabled = zoom >= 3;
  }

  function setZoom(next) {
    zoom = Math.max(1, Math.min(3, Math.round(next * 100) / 100));
    if (zoom <= 1) {
      panX = 0;
      panY = 0;
    } else {
      const maxPanX = (lbImg.clientWidth * (zoom - 1)) / 2;
      const maxPanY = (lbImg.clientHeight * (zoom - 1)) / 2;
      panX = Math.max(-maxPanX, Math.min(maxPanX, panX));
      panY = Math.max(-maxPanY, Math.min(maxPanY, panY));
    }
    applyTransform();
  }

  function resetTransform() {
    zoom = 1;
    panX = 0;
    panY = 0;
    applyTransform();
  }

  function updateLightboxCaption() {
    const item = lbItems[lbIndex];
    if (!item) return;
    const lang = getLang();
    const title = pickText(item.title, lang);
    const desc = pickText(item.description, lang);
    lbCounter.textContent = `${pad2(lbIndex + 1)}/${pad2(lbItems.length)}`;
    lbCaptionTitle.textContent = title;
    if (item.variant) {
      lbCaptionVariant.textContent = item.variant;
      lbCaptionVariant.hidden = false;
    } else {
      lbCaptionVariant.textContent = '';
      lbCaptionVariant.hidden = true;
    }
    lbCaptionDesc.textContent = desc;
    lbImg.alt = `${vehicleName} — ${title}`;
  }

  function buildLightboxThumbs() {
    const lang = getLang();
    const frag = document.createDocumentFragment();
    lbItems.forEach((item, idx) => {
      const btn = el('button', 'eg-lb-thumb', {
        type: 'button',
        role: 'listitem',
        'data-lb-thumb': idx,
        'aria-current': idx === lbIndex ? 'true' : 'false',
        'aria-label': `${pad2(idx + 1)}/${pad2(lbItems.length)} — ${pickText(item.title, lang)}`,
      });
      const img = el('img', '', {
        src: localURL(item.thumb || item.src),
        alt: '',
        loading: 'lazy',
        decoding: 'async',
        width: 96,
        height: 64,
      });
      btn.append(img);
      btn.addEventListener('click', () => showLightboxSlide(idx, true));
      frag.append(btn);
    });
    lbThumbs.replaceChildren(frag);
  }

  function syncActiveThumb() {
    const buttons = lbThumbs.querySelectorAll('.eg-lb-thumb');
    buttons.forEach((btn, idx) => {
      const active = idx === lbIndex;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-current', String(active));
      if (active) {
        btn.scrollIntoView({
          behavior: motion.matches ? 'instant' : 'smooth',
          inline: 'center',
          block: 'nearest',
        });
      }
    });
  }

  async function showLightboxSlide(index, animate = false) {
    const ticket = ++slideTicket;
    lbIndex = (index + lbItems.length) % lbItems.length;
    const item = lbItems[lbIndex];
    resetTransform();
    updateLightboxCaption();
    syncActiveThumb();

    const fullSrc = localURL(item.src);
    const thumbSrc = localURL(item.thumb || item.src);
    const applyImage = () => {
      if (animate && !motion.matches) {
        lbImg.classList.add('is-fading');
        setTimeout(() => {
          if (ticket !== slideTicket) return;
          lbImg.src = fullSrc;
          requestAnimationFrame(() => lbImg.classList.remove('is-fading'));
        }, 125);
      } else {
        lbImg.src = fullSrc;
      }
    };

    if (preloaded.has(item.src)) {
      applyImage();
    } else {
      if (!animate) lbImg.src = thumbSrc;
      const loader = new Image();
      loader.decoding = 'async';
      loader.src = fullSrc;
      try {
        await loader.decode();
        preloaded.add(item.src);
        if (ticket === slideTicket) applyImage();
      } catch {
        if (ticket === slideTicket) lbImg.src = thumbSrc;
      }
    }

    // Preload adjacent photos for smooth navigation
    if (lbItems.length > 1) {
      preloadFull(lbItems[(lbIndex + 1) % lbItems.length]);
      preloadFull(lbItems[(lbIndex - 1 + lbItems.length) % lbItems.length]);
    }
  }

  function stepLightbox(delta) {
    if (lbItems.length <= 1) return;
    showLightboxSlide(lbIndex + delta, true);
  }

  function runSharedZoom(fromRect, toRect, imgSrc, reverse = false) {
    if (motion.matches || !fromRect || !toRect || !fromRect.width || !toRect.width)
      return null;
    const ghost = el('img', 'eg-shared-ghost', { src: imgSrc, alt: '' });
    const start = reverse ? toRect : fromRect;
    const end = reverse ? fromRect : toRect;
    Object.assign(ghost.style, {
      left: `${start.left}px`,
      top: `${start.top}px`,
      width: `${start.width}px`,
      height: `${start.height}px`,
    });
    document.body.append(ghost);
    const dx = end.left + end.width / 2 - (start.left + start.width / 2);
    const dy = end.top + end.height / 2 - (start.top + start.height / 2);
    const sx = end.width / start.width;
    const sy = end.height / start.height;
    const anim = ghost.animate(
      [
        { transform: 'translate3d(0,0,0) scale(1,1)', opacity: reverse ? 1 : 0.85 },
        { transform: `translate3d(${dx}px,${dy}px,0) scale(${sx},${sy})`, opacity: reverse ? 0 : 1 },
      ],
      {
        duration: reverse ? 300 : 350,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'forwards',
      },
    );
    return { ghost, anim };
  }

  function openLightbox(list, index, triggerEl) {
    ensureLightbox();
    lbItems = list;
    lbIndex = index;
    lbOpen = true;
    openFromModal = modalOpen;
    lbReturnEl = triggerEl || document.activeElement;

    const sourceImg = triggerEl?.querySelector('img');
    const sourceRect = sourceImg?.getBoundingClientRect();
    const item = lbItems[lbIndex];

    if (!openFromModal) lockPageScroll();

    buildLightboxThumbs();
    renderLocalizedText();
    lbPrevBtn.hidden = lbItems.length <= 1;
    lbNextBtn.hidden = lbItems.length <= 1;

    lightbox.hidden = false;
    lightbox.classList.remove('is-closing');
    showLightboxSlide(lbIndex, false);

    if (sourceRect && sourceRect.width > 0 && !motion.matches) {
      lbImg.style.opacity = '0';
      requestAnimationFrame(() => {
        lightbox.classList.add('is-open');
        const targetRect = lbStage.getBoundingClientRect();
        const aspect = (item.width || 16) / (item.height || 10);
        let targetW = targetRect.width;
        let targetH = targetW / aspect;
        if (targetH > targetRect.height) {
          targetH = targetRect.height;
          targetW = targetH * aspect;
        }
        const computedTarget = {
          left: targetRect.left + (targetRect.width - targetW) / 2,
          top: targetRect.top + (targetRect.height - targetH) / 2,
          width: targetW,
          height: targetH,
        };
        const transition = runSharedZoom(
          sourceRect,
          computedTarget,
          localURL(item.thumb || item.src),
          false,
        );
        if (transition) {
          transition.anim.finished
            .catch(() => {})
            .finally(() => {
              transition.ghost.remove();
              lbImg.style.opacity = '';
            });
        } else {
          lbImg.style.opacity = '';
        }
      });
    } else {
      requestAnimationFrame(() => lightbox.classList.add('is-open'));
    }

    lbCloseBtn.focus({ preventScroll: true });
    document.addEventListener('keydown', onLightboxKeydown);
  }

  function closeLightbox() {
    if (!lbOpen) return;
    lbOpen = false;
    document.removeEventListener('keydown', onLightboxKeydown);

    // Locate corresponding tile in modal (if open) and scroll it into view
    let returnTarget = lbReturnEl;
    if (openFromModal && modalGrid) {
      const activeTile = modalGrid.querySelector(
        `[data-eg-tile-index="${lbIndex}"]`,
      );
      if (activeTile) {
        activeTile.scrollIntoView({ behavior: 'instant', block: 'center' });
        returnTarget = activeTile;
      }
    }

    const fromRect = returnTarget?.querySelector('img')?.getBoundingClientRect();
    const currentRect = lbImg.getBoundingClientRect();
    const item = lbItems[lbIndex];

    const finish = () => {
      lightbox.hidden = true;
      lightbox.classList.remove('is-open', 'is-closing');
      lbImg.style.opacity = '';
      if (!openFromModal) unlockPageScroll();
      returnTarget?.focus?.({ preventScroll: true });
    };

    if (motion.matches) {
      finish();
      return;
    }

    lightbox.classList.remove('is-open');
    lightbox.classList.add('is-closing');
    if (fromRect && fromRect.width > 0 && currentRect.width > 0) {
      lbImg.style.opacity = '0';
      const transition = runSharedZoom(
        fromRect,
        currentRect,
        localURL(item.thumb || item.src),
        true,
      );
      if (transition) {
        transition.anim.finished
          .catch(() => {})
          .finally(() => {
            transition.ghost.remove();
            finish();
          });
        return;
      }
    }
    setTimeout(finish, 300);
  }

  function onLightboxKeydown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeLightbox();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stepLightbox(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      stepLightbox(1);
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      setZoom(zoom + 0.5);
    } else if (event.key === '-') {
      event.preventDefault();
      setZoom(zoom - 0.5);
    } else if (event.key === '0' || event.key === 'Home') {
      event.preventDefault();
      resetTransform();
    }
  }

  // Live language synchronization across vi/en/fr/de
  renderLocalizedText();
  const langObserver = new MutationObserver(() => renderLocalizedText());
  langObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang'],
  });
}
