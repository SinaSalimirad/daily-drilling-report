"use client";
import { useSyncExternalStore } from "react";
import { useWells } from "./use-wells";

const storageKey = "dmr.activeWellId";
let current: string | null | undefined;
function read() {
  if (current === undefined) {
    try {
      current = localStorage.getItem(storageKey);
    } catch {
      current = null;
    }
  }
  return current;
}
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function select(id: string | null) {
  current = id;
  try {
    if (id) localStorage.setItem(storageKey, id);
    else localStorage.removeItem(storageKey);
  } catch {
    /* Keep this session's selection. */
  }
  for (const listener of listeners) listener();
}
export function useActiveWell() {
  const query = useWells();
  const id = useSyncExternalStore(subscribe, read, () => null);
  const well = query.data?.find((row) => row.id === id);
  return { ...query, well, select };
}
