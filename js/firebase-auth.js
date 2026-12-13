import { applyTheme } from './theme.js';
import { api } from './api.js';
// Public Firebase Web App identifiers. Session storage belongs to Firebase.
const firebaseConfig = {
  apiKey: 'AIzaSyBr1s58TDg2hRtcTI13frfOMqEaltoivkQ',
  authDomain: 'vinf21-9fd1e.firebaseapp.com',
  projectId: 'vinf21-9fd1e',
  storageBucket: 'vinf21-9fd1e.firebasestorage.app',
  messagingSenderId: '163617761330',
  appId: '1:163617761330:web:837649d297330b454c742b',
  measurementId: 'G-4MMTDZKGCX',
};

let client;
let activeAuth;
const listeners = new Set();
let profileSync;

function syncProfile(user, force = false) {
  if (!force && profileSync?.user === user) return;
  profileSync?.controller.abort();
  profileSync = undefined;
  if (!user) return;
  const controller = new AbortController();
  profileSync = { user, controller };
  const timeout = setTimeout(() => controller.abort(), 24000);
  void (async () => {
    const token = await user.getIdToken();
    if (controller.signal.aborted) return;
    const { preferences } = await api('auth/sync', {
      method: 'POST',
      token,
      signal: controller.signal,
    });
    if (preferences && !controller.signal.aborted) {
      const last = 'vinf21-pref-' + user.uid;
      const stamp = JSON.stringify(preferences);
      if (sessionStorage.getItem(last) !== stamp) {
        if (preferences.theme) applyTheme(preferences.theme, true);
        if (preferences.language)
          window.dispatchEvent(
            new CustomEvent('profile-language', {
              detail: preferences.language,
            }),
          );
        sessionStorage.setItem(last, stamp);
      }
    }
  })()
    .catch((error) => {
      if (!controller.signal.aborted)
        console.warn(
          'Account sync',
          error.status || error.code || 'unavailable',
        );
      // A later session restore can retry without blocking Firebase login.
      if (profileSync?.controller === controller) profileSync = undefined;
    })
    .finally(() => clearTimeout(timeout));
}

function profile(user) {
  if (!user) return null;
  const { uid, displayName, email, photoURL, emailVerified } = user;
  return { uid, displayName, email, photoURL, emailVerified };
}

async function initialize() {
  const [app, sdk] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js'),
  ]);
  const auth = sdk.getAuth(app.initializeApp(firebaseConfig));
  const provider = new sdk.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await auth.authStateReady();
  sdk.onAuthStateChanged(auth, (user) => {
    activeAuth = auth;
    syncProfile(user);
    for (const listener of listeners) listener(profile(user));
  });
  // A verification link can be opened in another tab or on another device.
  let checking = false;
  async function checkVerified() {
    const user = auth.currentUser;
    if (checking || !user || user.emailVerified || document.hidden) return;
    checking = true;
    try {
      await user.reload();
      if (!user.emailVerified || auth.currentUser !== user) return;
      await user.getIdToken(true);
      if (auth.currentUser !== user) return;
      syncProfile(user, true);
      for (const listener of listeners) listener(profile(user));
    } catch {
      /* Offline. Retry on the next return to the page. */
    } finally {
      checking = false;
    }
  }
  document.addEventListener('visibilitychange', checkVerified);
  window.addEventListener('focus', checkVerified);
  window.addEventListener('online', () => syncProfile(auth.currentUser));
  void checkVerified();
  return { auth, sdk, provider };
}

export function loadAuth() {
  return (client ??= initialize().catch((error) => {
    client = undefined;
    throw error;
  }));
}

export function observeAccount(listener) {
  listeners.add(listener);
  if (activeAuth) listener(profile(activeAuth.currentUser));
  else {
    const restore = () => loadAuth().catch(() => {});
    if (window.requestIdleCallback)
      window.requestIdleCallback(restore, { timeout: 1000 });
    else setTimeout(restore, 0);
  }
  return () => listeners.delete(listener);
}

export async function signInWithGoogle(remember, language) {
  const { auth, sdk, provider } = await loadAuth();
  if (auth.currentUser) return;
  auth.languageCode = language;
  await sdk.setPersistence(
    auth,
    remember ? sdk.browserLocalPersistence : sdk.browserSessionPersistence,
  );
  await sdk.signInWithPopup(auth, provider);
}

export async function signOutAccount() {
  const { auth, sdk } = await loadAuth();
  await sdk.signOut(auth);
}

export async function getFirebaseIdToken(forceRefresh = false) {
  const { auth } = await loadAuth();
  return auth.currentUser ? auth.currentUser.getIdToken(forceRefresh) : null;
}

export function googleErrorMessage(error) {
  switch (error?.code) {
    case 'auth/popup-blocked':
      return 'Hãy cho phép cửa sổ bật lên rồi thử lại.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
      return 'Đã hủy đăng nhập Google.';
    case 'auth/unauthorized-domain':
    case 'auth/operation-not-supported-in-this-environment':
      return 'Google chưa hỗ trợ đăng nhập trên tên miền này.';
    case 'auth/web-storage-unsupported':
      return 'Hãy cho phép trình duyệt lưu phiên rồi thử lại.';
    case 'auth/network-request-failed':
    case 'auth/timeout':
      return 'Không thể kết nối. Hãy kiểm tra mạng rồi thử lại.';
    default:
      return error instanceof TypeError
        ? 'Không thể kết nối. Hãy kiểm tra mạng rồi thử lại.'
        : 'Không thể đăng nhập Google. Vui lòng thử lại.';
  }
}

export async function emailAuth(mode, address, password, name, remember) {
  const { auth, sdk } = await loadAuth();
  auth.languageCode = document.documentElement.lang.split('-')[0];
  const email = address.trim();
  if (mode === 'recover') {
    try {
      await sdk.sendPasswordResetEmail(auth, email);
    } catch (error) {
      if (error.code !== 'auth/user-not-found') throw error;
    }
    return;
  }
  await sdk.setPersistence(
    auth,
    remember ? sdk.browserLocalPersistence : sdk.browserSessionPersistence,
  );
  if (mode === 'login')
    return sdk.signInWithEmailAndPassword(auth, email, password);
  if (mode !== 'register' || !name.trim()) throw Error();
  const policy = await sdk.validatePassword(auth, password);
  if (!policy.isValid || password.length < 8)
    throw Object.assign(Error(), { code: 'auth/weak-password' });
  const { user } = await sdk.createUserWithEmailAndPassword(
    auth,
    email,
    password,
  );
  try {
    await sdk.updateProfile(user, { displayName: name.trim() });
    await user.getIdToken(true);
    if (auth.currentUser === user) {
      for (const listener of listeners) listener(profile(user));
      profileSync?.controller.abort();
      profileSync = undefined;
      syncProfile(user);
    }
  } finally {
    await sdk.sendEmailVerification(user);
  }
}
export async function verifyMail() {
  const { auth, sdk } = await loadAuth();
  const u = auth.currentUser;
  if (!u) return false;
  await u.reload();
  if (!u.emailVerified) {
    await sdk.sendEmailVerification(u);
    return false;
  }
  const token = await u.getIdToken(true);
  await api('auth/sync', { method: 'POST', token });
  if (auth.currentUser !== u) return false;
  for (const listener of listeners) listener(profile(u));
  return true;
}
