"use client";

import { useAppData } from "@/hooks/use-app-data";

export function DataSyncStatus() {
  const {
    syncStatus,
    syncError,
    isReady,
    retryLoad,
    retrySave,
  } = useAppData();

  if (syncStatus === "loading" && !syncError) return null;

  if (syncError) {
    return (
      <aside className="mx-auto w-full max-w-3xl px-5 pt-4 sm:px-8">
        <div className="flex flex-col gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-6 text-destructive" role="alert">
            서버 동기화 오류: {syncError}
          </p>
          <button
            className="min-h-10 shrink-0 rounded-lg border border-destructive/40 px-3 text-sm font-semibold text-destructive hover:bg-destructive/10"
            onClick={isReady ? retrySave : retryLoad}
            type="button"
          >
            다시 시도
          </button>
        </div>
      </aside>
    );
  }

  if (syncStatus === "saving") {
    return (
      <p className="mx-auto w-full max-w-3xl px-5 pt-3 text-right text-xs text-muted-foreground sm:px-8" role="status">
        서버에 저장 중...
      </p>
    );
  }

  return null;
}
