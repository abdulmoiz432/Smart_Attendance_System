"use client";
import { useSyncExternalStore } from "react";
import { request } from "./api";

// The app state lives on the server. This keeps one copy in memory and refreshes it after every change.
let state = null;
let lastJson = "";
let error = "";
let inflight = null;
const subs = new Set();
const emit = () => subs.forEach((f) => f());
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };

export const getState = () => state;
export const getError = () => error;

export function refresh() {
  if (inflight) return inflight;
  inflight = request("/state")
    .then((d) => {
      error = "";
      const j = JSON.stringify(d);
      if (j !== lastJson) { lastJson = j; state = d; }
      emit();
      return d;
    })
    .catch((e) => { error = e.message; emit(); throw e; })
    .finally(() => { inflight = null; });
  return inflight;
}

export function clearState() { state = null; lastJson = ""; error = ""; emit(); }

export const useDb = () => useSyncExternalStore(subscribe, getState, () => null);
export const useStoreError = () => useSyncExternalStore(subscribe, getError, () => "");
