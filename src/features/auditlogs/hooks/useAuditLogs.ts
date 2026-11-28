import { useCallback, useEffect, useRef, useState } from "react";
import { auditLogService } from "../services";
import type { AuditLogItem, GetAuditLogsParams } from "../types";

export interface UseAuditLogsOptions {
  limit?: number;
  userId?: string;
  action?: string;
  tableName?: string;
  method?: string;
  isLive?: boolean;
  pollIntervalMs?: number;
}

function mergeLogsDedupe(incoming: AuditLogItem[], existing: AuditLogItem[]) {
  const seen = new Set<string>();
  const merged: AuditLogItem[] = [];
  for (const item of [...incoming, ...existing]) {
    const key = item.id || item.seq;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(item);
    }
  }
  return merged;
}

export function useAuditLogs(options: UseAuditLogsOptions = {}) {
  const {
    limit = 50,
    userId,
    action,
    tableName,
    method,
    isLive = true,
    pollIntervalMs = 2000,
  } = options;

  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [newestCursor, setNewestCursor] = useState<string | null>(null);
  const [oldestCursor, setOldestCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isFetchingMore, setIsFetchingMore] = useState<boolean>(false);
  const [isPolling, setIsPolling] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const newestCursorRef = useRef<string | null>(null);
  const isPollingRef = useRef<boolean>(false);

  const buildFilterParams = useCallback((): GetAuditLogsParams => {
    const p: GetAuditLogsParams = { limit };
    if (userId?.trim()) p.userId = userId.trim();
    if (action?.trim()) p.action = action.trim();
    if (tableName?.trim()) p.tableName = tableName.trim();
    if (method?.trim()) p.method = method.trim();
    return p;
  }, [limit, userId, action, tableName, method]);

  const applyInitialResponse = useCallback(
    (res: Awaited<ReturnType<typeof auditLogService.getLogs>>) => {
      const items = Array.isArray(res?.logs) ? res.logs : [];
      setLogs(items);
      const newest = res?.cursor?.newest ?? null;
      const oldest = res?.cursor?.oldest ?? null;
      setNewestCursor(newest);
      newestCursorRef.current = newest;
      setOldestCursor(oldest);
      setHasMore(Boolean(res?.hasMore));
      setError(null);
      setIsLoading(false);
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    auditLogService
      .getLogs(buildFilterParams())
      .then((res) => {
        if (!cancelled) applyInitialResponse(res);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const e = err as { response?: { data?: { message?: string } } };
          setError(e?.response?.data?.message || "Unable to load audit logs.");
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [buildFilterParams, applyInitialResponse]);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await auditLogService.getLogs(buildFilterParams());
      applyInitialResponse(res);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setError(e?.response?.data?.message || "Unable to load audit logs.");
      setIsLoading(false);
    }
  }, [buildFilterParams, applyInitialResponse]);

  const pollNewer = useCallback(async () => {
    const since = newestCursorRef.current;
    if (!since || isPollingRef.current) return;

    isPollingRef.current = true;
    setIsPolling(true);
    try {
      let keepFetching = true;
      let currentSince: string | null = since;
      let safetyLoops = 0;

      while (keepFetching && currentSince && safetyLoops < 3) {
        safetyLoops += 1;
        const res = await auditLogService.getLogs({
          ...buildFilterParams(),
          since: currentSince,
        });
        const fresh = Array.isArray(res?.logs) ? res.logs : [];
        if (fresh.length > 0) {
          setLogs((prev) => mergeLogsDedupe(fresh, prev));
        }
        if (res?.cursor?.newest) {
          currentSince = res.cursor.newest;
          newestCursorRef.current = res.cursor.newest;
          setNewestCursor(res.cursor.newest);
        }
        keepFetching = Boolean(res?.hasMore) && fresh.length > 0;
      }
    } catch {
      // Ignore transient polling errors
    } finally {
      isPollingRef.current = false;
      setIsPolling(false);
    }
  }, [buildFilterParams]);

  useEffect(() => {
    if (!isLive || isLoading) return;
    const timer = window.setInterval(() => {
      void pollNewer();
    }, pollIntervalMs);
    return () => window.clearInterval(timer);
  }, [isLive, isLoading, pollIntervalMs, pollNewer]);

  const loadMore = useCallback(async () => {
    if (!oldestCursor || isFetchingMore || !hasMore) return;
    setIsFetchingMore(true);
    try {
      const res = await auditLogService.getLogs({
        ...buildFilterParams(),
        before: oldestCursor,
      });
      const older = Array.isArray(res?.logs) ? res.logs : [];
      if (older.length > 0) {
        setLogs((prev) => mergeLogsDedupe(prev, older));
      }
      if (res?.cursor?.oldest) {
        setOldestCursor(res.cursor.oldest);
      }
      setHasMore(Boolean(res?.hasMore));
    } finally {
      setIsFetchingMore(false);
    }
  }, [oldestCursor, isFetchingMore, hasMore, buildFilterParams]);

  return {
    logs,
    newestCursor,
    oldestCursor,
    hasMore,
    isLoading,
    isFetchingMore,
    isPolling,
    error,
    refetch,
    loadMore,
  };
}
