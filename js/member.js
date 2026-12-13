import { api } from './api.js';
import { loadAuth } from './firebase-auth.js';
import { localizeText as t } from './language.js';
let account,
  session,
  lists = {};
export async function privateApi(path, options = {}, uid = account?.uid) {
  const { auth } = await loadAuth();
  const user = auth.currentUser;
  if (!user || user.uid !== uid) throw Error('session');
  if (
    !user.emailVerified &&
    options.method === 'POST' &&
    ['service-bookings', 'accessory-orders'].includes(path)
  ) {
    await user.reload();
    if (user.emailVerified) await user.getIdToken(true);
  }
  const token = await user.getIdToken();
  if (auth.currentUser !== user) throw Error('session');
  const result = await api(path, {
    ...options,
    token,
    signal: session?.signal,
  });
  if (auth.currentUser !== user) throw Error('session');
  return result;
}
function refresh() {
  window.dispatchEvent(new Event('favoriteschange'));
  window.dispatchEvent(new Event('recentchange'));
}
export function setMember(user) {
  if (user && account?.uid === user.uid) {
    account = user;
    return;
  }
  session?.abort();
  session = new AbortController();
  account = user;
  lists = {};
  refresh();
  window.dispatchEvent(new Event('memberchange'));
  document.querySelector('#member-panel')?.close();
  if (user)
    for (const k of ['favorites', 'history']) {
      const current = lists;
      privateApi(k)
        .then((rows) => {
          if (current === lists && !lists[k]) {
            lists[k] = rows;
            refresh();
          }
        })
        .catch(() => {});
    }
}
export function ids(k, store) {
  return account ? lists[k] || [] : store.read();
}
export function failure() {
  const host = document.querySelector('dialog[open]') || document.body;
  let notice = host.querySelector('[data-account-error]');
  if (!notice) {
    notice = document.createElement('p');
    notice.dataset.accountError = '';
    notice.setAttribute('role', 'alert');
    notice.className = 'booking-note';
    host.prepend(notice);
    if (host === document.body)
      Object.assign(notice.style, {
        position: 'fixed',
        inset: 'auto 1rem 1rem',
        zIndex: '10000',
        margin: 'auto',
        maxWidth: '30rem',
        pointerEvents: 'none',
      });
  }
  notice.textContent = t('Không thể kết nối tài khoản. Vui lòng thử lại.');
  clearTimeout(notice.timer);
  notice.timer = setTimeout(() => notice.remove(), 5000);
}
let queue = Promise.resolve();
export function change(k, store, id, forceRemove = false) {
  const initial = account;
  queue = queue
    .then(async () => {
      const { auth } = await loadAuth();
      if (account !== initial && initial) return;
      if (auth.currentUser && !account)
        await new Promise((r) => setTimeout(r, 0));
      if (auth.currentUser?.uid !== account?.uid) return;
      const uid = account?.uid;
      if (!uid && !store) return;
      const old = uid
        ? lists[k] || (await privateApi(k, {}, uid))
        : store.read();
      const remove = forceRemove || (k === 'favorites' && old.includes(id));
      const next = id
        ? [...(remove ? [] : [id]), ...old.filter((x) => x !== id)]
        : [];
      if (uid) {
        await privateApi(
          k + (id ? '/' + encodeURIComponent(id) : ''),
          { method: !id || remove ? 'DELETE' : 'PUT' },
          uid,
        );
        if (account?.uid !== uid) return;
        lists[k] = next;
      } else store.write(next);
      refresh();
    })
    .catch(() => {
      if (k === 'favorites' || !id) failure();
    });
  return queue;
}
