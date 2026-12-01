"use client";

import { useCallback, useState } from "react";
import { DEMO_HISTORY, DEMO_LEADERBOARD, DEMO_SITES, demoHistorical } from "@/lib/demo-data";

export type Site = {
  site_id: string;
  timestamp?: string;
  flow_lpm: number;
  volume_liters?: number;
  status: "unknown" | "normal" | "alert";
  anomaly_score?: number | null;
};

export type Alert = {
  id: string;
  site_id: string;
  type: string;
  flow_lpm: number;
  timestamp: string;
  score?: number | null;
};

export type HistoricalResult = {
  status: "clear" | "anomaly_detected";
  samples_analysed: number;
  anomalies: Alert[];
};

const DEMO_ALERTS: Alert[] = Object.values(DEMO_SITES)
  .filter((site) => site.status === "alert")
  .map((site) => {
    const anomaly = demoHistorical(site.site_id).anomalies[0];
    return {
      id: `demo-alert-${site.site_id}`,
      site_id: site.site_id,
      type: "Débit nocturne inhabituel · scénario simulé",
      flow_lpm: anomaly?.flow_lpm ?? site.flow_lpm,
      timestamp: anomaly?.timestamp ?? new Date(Date.UTC(2026, 0, 1, 3)).toISOString(),
    };
  });

const DEMO_TESTS: Record<string, HistoricalResult> = Object.fromEntries(
  Object.keys(DEMO_SITES).map((siteId) => [siteId, demoHistorical(siteId)]),
);

/** Autonomous prototype data; no backend or tunnel is required. */
export function useDemoData() {
  const [testing, setTesting] = useState<string | null>(null);
  const [tests, setTests] = useState<Record<string, HistoricalResult>>(DEMO_TESTS);

  const testHistorical = useCallback(async (siteId: string): Promise<HistoricalResult> => {
    setTesting(siteId);
    await new Promise<void>((resolve) => window.setTimeout(resolve, 450));
    const result = demoHistorical(siteId);
    setTests((current) => ({ ...current, [siteId]: result }));
    setTesting(null);
    return result;
  }, []);

  return {
    sites: DEMO_SITES,
    history: DEMO_HISTORY,
    alerts: DEMO_ALERTS,
    leaderboard: DEMO_LEADERBOARD,
    tests,
    testing,
    testHistorical,
  };
}
