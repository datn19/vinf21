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
    for (const listener of listeners) listener(profile(user));
  });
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
