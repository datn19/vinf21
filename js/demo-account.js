// Chỉ lưu mã tra cứu email và bộ kiểm tra mật khẩu cho tài khoản mô phỏng.
const encoder = new TextEncoder();
let database;

function openDatabase() {
  if (!database) {
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open('vinfast-demo-account', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('accounts');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch(error => {
      database = undefined;
      throw error;
    });
  }
  return database;
}

function requestAccount(db, id, record, replace = false) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('accounts', record ? 'readwrite' : 'readonly');
    const store = transaction.objectStore('accounts');
    const request = record
      ? (replace ? store.put(record, id) : store.add(record, id))
      : store.get(id);
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

async function passwordVerifier(password, salt) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({
    name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000,
  }, key, 256));
}

export async function checkDemoAccount(email, password, mode) {
  const db = await openDatabase();
  const id = await crypto.subtle.digest('SHA-256', encoder.encode(email.trim().toLowerCase()));
  if (mode === 'register' || mode === 'recover') {
    const replace = mode === 'recover';
    if (replace && !await requestAccount(db, id)) {
      return 'Trình duyệt này chưa có tài khoản mô phỏng với email đã nhập.';
    }
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const verifier = await passwordVerifier(password, salt);
    try {
      await requestAccount(db, id, { salt, verifier }, replace);
    } catch (error) {
      if (error.name === 'ConstraintError') return 'Email này đã được đăng ký trên trình duyệt này.';
      throw error;
    }
  } else {
    const record = await requestAccount(db, id);
    if (record) {
      const candidate = await passwordVerifier(password, record.salt);
      if (candidate.every((byte, index) => byte === record.verifier[index])) return '';
    }
    return 'Email hoặc mật khẩu chưa đúng.';
  }
  return '';
}
