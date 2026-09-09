"use client";

import { useCallback, useEffect, useState } from "react";
import type { CatalogEntry, OperatorStackItem, SavedDecision, WatchlistEntry } from "@ai-stack-observatory/core";
import { withBasePath } from "@/lib/base-path";

export interface StackData { stack: OperatorStackItem[]; entries: CatalogEntry[]; decisions: SavedDecision[]; watchlist: WatchlistEntry[] }
export async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(withBasePath(path), { cache: "no-store", ...options, headers: { "Content-Type": "application/json", ...options?.headers } });
  const body = await response.json().catch(() => null) as (T & { error?: string; code?: string }) | null;
  if (!response.ok || !body) throw new Error(body?.error ? `${body.error}${body.code ? ` (${body.code})` : ""}` : `Request failed (HTTP ${response.status}). No result was generated.`);
  return body;
}
export function useResource<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((value) => value + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    request<T>(path, { signal: controller.signal }).then((result) => {
      if (!controller.signal.aborted) setData(result);
    }).catch((reason: unknown) => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Unable to load saved data.");
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [path, version]);
  return { data, error, loading, reload };
}
