export const AUTH_TOKEN_STORAGE_KEY = "codefest-admin-token";

export function getStoredAuthToken() {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
}
