import { privateApi } from './member.js';
import { loadAuth } from './firebase-auth.js';

export async function signedRequest(path, options) {
  const { auth } = await loadAuth();
  if (!auth.currentUser) {
    const login = document.querySelector('#account-notice');
    if (login && !login.open) login.showModal();
    throw Object.assign(Error('login'), { status: 401 });
  }
  return privateApi(path, options, auth.currentUser.uid);
}
