import { localURL } from './routes.js';

export function illustratedPanel(src, alt, content, fallback = '') {
  return `<div class="info-panel">
    <figure><img src="${src}" alt="${alt}" loading="lazy" width="640" height="420" data-info-image="${fallback}">
    <svg hidden aria-hidden="true" viewBox="0 0 300 180" fill="none" stroke="currentColor" stroke-width="4">
      <rect x="68" y="45" width="152" height="90" rx="10"/><path d="M220 78h12v24h-12M95 67v46m20-46v46m20-46v46"/>
      <path fill="currentColor" d="m181 59-26 34h16l-6 27 28-37h-17Z"/>
    </svg></figure>
    <div>${content}</div></div>`;
}

export function initInfoMedia(main) {
  for (const img of main.querySelectorAll('[data-info-image]')) {
    function fallback() {
      if (img.dataset.infoImage) {
        img.src = localURL(img.dataset.infoImage);
        img.dataset.infoImage = '';
      } else {
        img.hidden = true;
        img.nextElementSibling.removeAttribute('hidden');
      }
    }
    img.addEventListener('error', fallback);
    if (img.complete && !img.naturalWidth) fallback();
  }
  for (const video of main.querySelectorAll('video[data-info-video]')) {
    function poster() {
      const image = document.createElement('img');
      image.src = video.poster;
      image.alt = video.getAttribute('aria-label');
      video.replaceWith(image);
    }
    video.addEventListener('error', poster);
    if (video.error) poster();
  }
}

export function serviceLinks(id) {
  const family = id.startsWith('scooter-') ? 'scooter' : id.startsWith('ebus-') ? 'ebus' : 'car';
  const prefix = family === 'car' ? '' : family + '-';
  const items = [
    [prefix + 'warranty', 'Chính sách bảo hành'],
    [prefix + 'maintenance', 'Dịch vụ bảo dưỡng'],
    [prefix + 'repair', 'Dịch vụ sửa chữa'],
    ...(family === 'scooter' ? [['scooter-battery','Pin và trạm sạc']] : [[prefix+'rescue','Thông tin cứu hộ']]),
    [family+'-documents','Tài liệu xe'],
    ['locations','Tra cứu xưởng dịch vụ'],
    ['service-booking','Đặt lịch dịch vụ'],
  ];
  return `<nav class="service-paths container" aria-label="Dịch vụ hậu mãi">${items.filter(([key])=>key!==id)
    .map(([key,label])=>`<a href="${localURL('pages/'+key+'.html')}">${label}</a>`).join('')}</nav>`;
}
