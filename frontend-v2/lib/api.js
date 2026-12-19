export const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const KEY = "attendiq-token";
export const SESSION_EVENT = "attendiq-session";

export const getToken = () => { try { return localStorage.getItem(KEY) || sessionStorage.getItem(KEY); } catch { return null; } };
export function clearToken() { try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); } catch {} }
export function setToken(token, remember) {
  clearToken();
  try { (remember ? localStorage : sessionStorage).setItem(KEY, token); } catch {}
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export class ApiError extends Error {
  constructor(status, detail) {
    super(typeof detail === "string" ? detail : detail?.message || "Request failed");
    this.status = status;
    this.detail = detail;
  }
}

export async function request(path, { method = "GET", body } = {}) {
  const token = getToken();
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  let res;
  try {
    res = await fetch(API + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Is the backend running?");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) { clearToken(); window.dispatchEvent(new Event(SESSION_EVENT)); }
    let detail = data.detail;
    if (Array.isArray(detail)) detail = detail.map((d) => `${(d.loc || []).slice(-1)[0]}: ${d.msg}`).join("; ");
    throw new ApiError(res.status, detail || "Request failed");
  }
  return data;
}

// Runs an action. On failure it shows a toast (unless silent) and returns { ok: false, message }.
export async function act(fn, { silent = false } = {}) {
  try {
    return await fn();
  } catch (e) {
    if (!silent) window.dispatchEvent(new CustomEvent("attendiq-toast", { detail: { title: e.message, type: "error" } }));
    return { ok: false, message: e.message, status: e.status };
  }
}
