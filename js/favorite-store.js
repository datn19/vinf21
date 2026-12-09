import { VehicleIdStore } from './vehicle-id-store.js';

const STORAGE_KEY = 'vinfast-favorites';
const favoriteStore = new VehicleIdStore(STORAGE_KEY);

export function favoriteIds() {
  return new Set(favoriteStore.read());
}

export function toggleFavorite(id) {
  const favorites = favoriteIds();
  if (favorites.has(id)) favorites.delete(id);
  else favorites.add(id);
  favoriteStore.write([...favorites]);
  window.dispatchEvent(new CustomEvent('favoriteschange'));
  return favorites.has(id);
}

export function initFavoriteButtons(root = document) {
  const update = () => {
    const favorites = favoriteIds();
    root.querySelectorAll('[data-favorite]').forEach((button) => {
      const active = favorites.has(button.dataset.favorite);
      button.classList.toggle('is-favorite', active);
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute(
        'aria-label',
        `${active ? 'Bỏ khỏi' : 'Thêm vào'} danh sách yêu thích`,
      );
      button.title = active ? 'Bỏ khỏi yêu thích' : 'Thêm vào yêu thích';
    });
  };
  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-favorite]');
    if (!button || !root.contains(button)) return;
    event.preventDefault();
    toggleFavorite(button.dataset.favorite);
    update();
  });
  window.addEventListener('favoriteschange', update);
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      window.dispatchEvent(new CustomEvent('favoriteschange'));
    }
  });
  update();
}
