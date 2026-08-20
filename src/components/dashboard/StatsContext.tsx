"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { FileStats } from "@/lib/files/stats";

type StatsContextValue = {
  stats: FileStats;
  setStats: (next: FileStats | ((current: FileStats) => FileStats)) => void;
};

const StatsContext = createContext<StatsContextValue | null>(null);

export function StatsProvider({
  initialStats,
  children,
}: {
  initialStats: FileStats;
  children: ReactNode;
}) {
  const [stats, setStats] = useState(initialStats);
  return <StatsContext.Provider value={{ stats, setStats }}>{children}</StatsContext.Provider>;
}

export function useStats() {
  const ctx = useContext(StatsContext);
  if (!ctx) throw new Error("useStats must be used within a StatsProvider");
  return ctx;
}
