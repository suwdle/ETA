"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { createDefaultAppData } from "@/data/defaults";
import { loadLegacyAppDataForMigration } from "@/lib/storage";
import { createClient } from "@/lib/supabase/client";
import {
  loadAppDataFromSupabase,
  saveAppDataToSupabase,
} from "@/lib/supabase/app-data";
import type { AppData } from "@/types";

interface AppDataContextValue {
  data: AppData;
  setData: Dispatch<SetStateAction<AppData>>;
  isReady: boolean;
  syncStatus: "loading" | "saved" | "saving" | "error";
  syncError: string;
  legacyData: AppData | null;
  importLegacyData: () => void;
  dismissLegacyData: () => void;
  retryLoad: () => void;
  retrySave: () => void;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(createDefaultAppData);
  const [isReady, setIsReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] =
    useState<AppDataContextValue["syncStatus"]>("loading");
  const [syncError, setSyncError] = useState("");
  const [legacyData, setLegacyData] = useState<AppData | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saveAttempt, setSaveAttempt] = useState(0);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const currentUserId = useRef<string | null>(null);

  useEffect(() => {
    const client = createClient();
    const { data: authListener } = client.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        currentUserId.current = null;
        setUserId(null);
        setData(createDefaultAppData());
        setLegacyData(null);
        setIsReady(true);
        setSyncStatus("saved");
        setSyncError("");
      } else if (
        event === "SIGNED_IN" &&
        session?.user.id !== currentUserId.current
      ) {
        currentUserId.current = null;
        setUserId(null);
        setData(createDefaultAppData());
        setLegacyData(null);
        setIsReady(false);
        setSyncStatus("loading");
        setSyncError("");
        setLoadAttempt((attempt) => attempt + 1);
      }
    });

    return () => authListener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let isMounted = true;
    const client = createClient();

    void client.auth.getUser().then(async ({ data: authData, error: authError }) => {
      if (authError && authError.name !== "AuthSessionMissingError") {
        throw authError;
      }
      if (!authData.user) {
        if (isMounted) {
          currentUserId.current = null;
          setUserId(null);
          setIsReady(true);
          setSyncStatus("saved");
        }
        return;
      }

      const result = await loadAppDataFromSupabase(client);
      const localData = result.hasData ? null : loadLegacyAppDataForMigration();
      if (!isMounted) return;
      currentUserId.current = authData.user.id;
      setUserId(authData.user.id);
      setData(result.data);
      setLegacyData(localData);
      setIsReady(true);
      setSyncStatus("saved");
    }).catch((error: unknown) => {
      if (!isMounted) return;
      currentUserId.current = null;
      setUserId(null);
      setSyncError(error instanceof Error ? error.message : "서버 데이터를 불러오지 못했습니다.");
      setSyncStatus("error");
    });

    return () => {
      isMounted = false;
    };
  }, [loadAttempt]);

  useEffect(() => {
    if (!isReady || !userId || legacyData) return;
    const client = createClient();
    const timeoutId = window.setTimeout(() => {
      setSyncStatus("saving");
      setSyncError("");
      const save = saveQueue.current.then(() =>
        saveAppDataToSupabase(client, data, userId),
      );
      saveQueue.current = save.catch(() => {});
      void save.then(
        () => {
          if (currentUserId.current !== userId) return;
          setSyncStatus("saved");
        },
        (error: unknown) => {
          if (currentUserId.current !== userId) return;
          setSyncError(error instanceof Error ? error.message : "서버에 데이터를 저장하지 못했습니다.");
          setSyncStatus("error");
        },
      );
    }, 350);

    return () => window.clearTimeout(timeoutId);
  }, [data, isReady, legacyData, saveAttempt, userId]);

  function importLegacyData() {
    if (!legacyData) return;
    setData(legacyData);
    setLegacyData(null);
  }

  function dismissLegacyData() {
    setLegacyData(null);
  }

  function retryLoad() {
    currentUserId.current = null;
    setUserId(null);
    setData(createDefaultAppData());
    setIsReady(false);
    setSyncStatus("loading");
    setSyncError("");
    setLoadAttempt((attempt) => attempt + 1);
  }

  function retrySave() {
    setSaveAttempt((attempt) => attempt + 1);
  }

  return (
    <AppDataContext.Provider
      value={{
        data,
        setData,
        isReady,
        syncStatus,
        syncError,
        legacyData,
        importLegacyData,
        dismissLegacyData,
        retryLoad,
        retrySave,
      }}
    >
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData(): AppDataContextValue {
  const context = useContext(AppDataContext);
  if (!context) {
    throw new Error("useAppData는 AppDataProvider 내부에서 사용해야 합니다.");
  }
  return context;
}