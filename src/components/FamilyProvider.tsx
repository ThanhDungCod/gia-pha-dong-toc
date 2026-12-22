"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AuthState,
  FamilyConfig,
  FamilyDataResponse,
  Person,
} from "@/types/family";

interface FamilyContextValue {
  config: FamilyConfig | null;
  people: Person[];
  auth: AuthState;
  storageMode: "github" | "local";
  loading: boolean;
  error: string | null;
  refreshData: () => Promise<void>;
  unlockModalOpen: boolean;
  setUnlockModalOpen: (open: boolean) => void;
}

const FamilyContext = createContext<FamilyContextValue | null>(null);

export function FamilyProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = useState<FamilyConfig | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [auth, setAuth] = useState<AuthState>({
    isFamilyUnlocked: false,
    isAdmin: false,
  });
  const [storageMode, setStorageMode] = useState<"github" | "local">("local");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const hasLoadedRef = useRef(false);

  const refreshData = useCallback(async () => {
    try {
      if (!hasLoadedRef.current) {
        setLoading(true);
      }
      const res = await fetch("/api/family", { cache: "no-store" });
      if (!res.ok) throw new Error("Không thể tải dữ liệu gia phả");
      const data = (await res.json()) as FamilyDataResponse;
      setConfig(data.config);
      setPeople(data.people);
      setAuth(data.auth);
      setStorageMode(data.storageMode);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Đã xảy ra lỗi tải dữ liệu"
      );
    } finally {
      hasLoadedRef.current = true;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  return (
    <FamilyContext.Provider
      value={{
        config,
        people,
        auth,
        storageMode,
        loading,
        error,
        refreshData,
        unlockModalOpen,
        setUnlockModalOpen,
      }}
    >
      {children}
    </FamilyContext.Provider>
  );
}

export function useFamilyData(): FamilyContextValue {
  const ctx = useContext(FamilyContext);
  if (!ctx) {
    throw new Error("useFamilyData must be used inside FamilyProvider");
  }
  return ctx;
}
