import { localizeText as t } from './language.js';
export function showLoadError(status, error, retry) {
  if (error.code === 'api/unconfigured') {
    status.textContent = t('Trang này chưa được kết nối với máy chủ.');
    return;
  }
  status.textContent =
    t('Không thể tải dữ liệu. Vui lòng thử lại.') +
    (error.status ? ' (HTTP ' + error.status + ') ' : ' ');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'booking-link';
  button.textContent = t('Thử lại');
  button.onclick = retry;
  status.append(button);
}
