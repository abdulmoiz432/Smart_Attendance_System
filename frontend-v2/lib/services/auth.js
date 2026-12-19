"use client";
import { useEffect, useState } from "react";
import { act, request, getToken, setToken, clearToken, SESSION_EVENT } from "../api";
import { useDb, useStoreError, refresh, clearState, getState } from "../store";

export function useSession() {
  const db = useDb();
  const error = useStoreError();
  const [token, setTok] = useState(undefined);

  useEffect(() => {
    const sync = () => setTok(getToken());
    sync();
    window.addEventListener(SESSION_EVENT, sync);
    return () => window.removeEventListener(SESSION_EVENT, sync);
  }, []);
  useEffect(() => {
    if (token === undefined) return;
    if (!token) clearState();
    else if (!getState()) refresh().catch(() => {});
  }, [token]);

  return {
    user: token && db ? db.me : null,
    loading: token === undefined || (!!token && !db && !error),
    offline: !!token && !db && !!error,
  };
}

// Keeps the data fresh: every 15 seconds and whenever the tab gets focus again.
export function useLiveRefresh(active) {
  useEffect(() => {
    if (!active) return;
    const tick = () => refresh().catch(() => {});
    const t = setInterval(tick, 15000);
    window.addEventListener("focus", tick);
    return () => { clearInterval(t); window.removeEventListener("focus", tick); };
  }, [active]);
}

export const login = ({ email, password, role, remember }) =>
  act(async () => {
    try {
      const d = await request("/auth/login", { method: "POST", body: { email, password, role, remember } });
      const commit = async () => { setToken(d.token, remember); await refresh(); };
      return { ok: true, user: d.user, firstApproval: d.firstApproval, commit };
    } catch (e) {
      if (e.status === 401) return { ok: false, reason: "invalid", message: e.message };
      if (e.status === 403 && e.detail?.code === "role") return { ok: false, reason: "role", message: e.detail.message };
      if (e.status === 403 && e.detail?.code) return { ok: false, reason: e.detail.code, user: e.detail.user };
      throw e;
    }
  });

export const markApprovalSeen = () => act(async () => { await request("/auth/approval-seen", { method: "POST" }); await refresh(); return { ok: true }; });

export function logout() {
  clearToken();
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export const registerTeacher = (data) =>
  act(async () => {
    const d = await request("/auth/register-teacher", { method: "POST", body: { name: data.name.trim(), email: data.email.trim(), password: data.password, department: data.department, designation: data.designation, avatar: data.avatar || "" } });
    return { ok: true, user: d.user };
  }, { silent: true });

export const updateProfile = (_id, patch) => act(async () => { await request("/me", { method: "PATCH", body: patch }); await refresh(); return { ok: true }; });
export const markNotificationsRead = () => act(async () => { await request("/notifications/read", { method: "POST" }); await refresh(); return { ok: true }; });
