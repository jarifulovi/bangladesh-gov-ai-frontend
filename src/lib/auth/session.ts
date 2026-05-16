const isBrowser = typeof window !== "undefined";

export const SESSION_STORAGE_KEY = "bg_session_id";
export const USER_ID_STORAGE_KEY = "bg_user_id";

export function storeSession(sessionId: string, userId?: string) {
  if (!isBrowser) {
    return;
  }

  localStorage.setItem(SESSION_STORAGE_KEY, sessionId);
  if (userId) {
    localStorage.setItem(USER_ID_STORAGE_KEY, userId);
  }
}

export function getSessionId() {
  if (!isBrowser) {
    return null;
  }

  return localStorage.getItem(SESSION_STORAGE_KEY);
}

export function clearSession() {
  if (!isBrowser) {
    return;
  }

  localStorage.removeItem(SESSION_STORAGE_KEY);
  localStorage.removeItem(USER_ID_STORAGE_KEY);
}
