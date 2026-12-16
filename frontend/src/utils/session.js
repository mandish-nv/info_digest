// Single source of truth for the logged-in session ({ token, user }).
// "Remember me" sessions live in localStorage; others in sessionStorage.
const KEY = "infodigest.session";
const EVENT = "infodigest:session";

let cachedRaw;
let cachedSession = null;

function readRaw() {
  return sessionStorage.getItem(KEY) || localStorage.getItem(KEY);
}

export function getSession() {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cachedSession = raw ? JSON.parse(raw) : null;
    } catch {
      cachedSession = null;
    }
  }
  return cachedSession;
}

export const getToken = () => getSession()?.token ?? null;
export const getUser = () => getSession()?.user ?? null;
export const isLoggedIn = () => Boolean(getToken());
export const isAdmin = () => Boolean(getUser()?.adminAccess);

function notify() {
  window.dispatchEvent(new Event(EVENT));
}

export function saveSession({ token, user }, remember = true) {
  clearSession({ silent: true });
  (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify({ token, user }));
  notify();
}

/** Refresh the stored user (e.g. after /auth/me) without changing where it is stored. */
export function updateUser(user) {
  const session = getSession();
  if (!session) return;
  const store = localStorage.getItem(KEY) ? localStorage : sessionStorage;
  store.setItem(KEY, JSON.stringify({ ...session, user }));
  notify();
}

export function clearSession({ silent = false } = {}) {
  sessionStorage.removeItem(KEY);
  localStorage.removeItem(KEY);
  if (!silent) notify();
}

/** Subscribe to session changes in this tab and in other tabs. */
export function subscribe(callback) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}
