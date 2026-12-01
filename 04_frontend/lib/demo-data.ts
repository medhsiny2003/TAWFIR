import { GovernanceRow } from "@/components/leaderboard";
import { Alert, HistoricalResult, Site } from "@/hooks/useEventSource";

const base = [
  { id: "ENS", flow: 8.42, score: 91, loss: 2.1, students: 1000, area: 15000, expected: 35000, liters: 12125 },
  { id: "EST_CASA", flow: 12.68, score: 86, loss: 3.8, students: 1500, area: 20000, expected: 52500, liters: 18259 },
  { id: "ENSEM", flow: 10.15, score: 83, loss: 4.2, students: 1200, area: 18000, expected: 42000, liters: 14616 },
  { id: "EHTP", flow: 6.31, score: 95, loss: 1.2, students: 800, area: 12000, expected: 28000, liters: 9086 },
  { id: "FS_AIN_CHOCK", flow: 31.74, score: 74, loss: 8.6, students: 4000, area: 30000, expected: 140000, liters: 45706 },
  { id: "FSJES_AIN_CHOCK", flow: 27.2, score: 78, loss: 6.4, students: 3500, area: 25000, expected: 122500, liters: 39168 },
];
export const DEMO_SITES: Record<string, Site> = Object.fromEntries(base.map((site) => [site.id, { site_id: site.id, flow_lpm: site.flow, timestamp: new Date().toISOString(), volume_liters: Number((site.flow / 6).toFixed(2)), status: site.id === "FS_AIN_CHOCK" ? "alert" : "normal" }]));
export const DEMO_HISTORY: Record<string, Site[]> = Object.fromEntries(base.map((site, s) => [site.id, Array.from({ length: 24 }, (_, i) => { const hour = new Date(); hour.setMinutes(0, 0, 0); hour.setHours(hour.getHours() - 23 + i); const peak = hour.getHours() >= 8 && hour.getHours() <= 17 ? 1.18 : .34; const wobble = Math.sin(i * .71 + s) * .11 + ((i * 7 + s * 3) % 9) / 100; const flow = Math.max(.12, site.flow * peak * (1 + wobble)); return { site_id: site.id, timestamp: hour.toISOString(), flow_lpm: Number(flow.toFixed(2)), status: "normal" as const }; })]));
export const DEMO_LEADERBOARD: GovernanceRow[] = [...base].sort((a, b) => b.score - a.score).map((site, index) => ({ site_id: site.id, name: ({ ENS: "École Normale Supérieure", EST_CASA: "EST Casablanca", ENSEM: "ENSEM Casablanca", EHTP: "École Hassania des Travaux Publics", FS_AIN_CHOCK: "Faculté des Sciences Aïn Chock", FSJES_AIN_CHOCK: "FSJES Aïn Chock" } as Record<string, string>)[site.id], students: site.students, area_m2: site.area, expected_liters_day: site.expected, estimated_liters_day: site.liters, loss_rate: site.loss, open_alerts: site.id === "FS_AIN_CHOCK" ? 1 : 0, score: site.score, rank: index + 1, breakdown: { efficiency: Math.round(site.score * .4), leak_management: site.id === "FS_AIN_CHOCK" ? 30 : 40, loss_control: Math.round(site.score * .2) } }));
export function demoHistorical(siteId: string): HistoricalResult { const leak: Alert = { id: `demo-${siteId}`, site_id: siteId, type: "Fuite simulée dans l’historique", flow_lpm: DEMO_SITES[siteId].flow_lpm, timestamp: new Date(Date.now() - 3_600_000).toISOString() }; const anomalies = siteId === "FS_AIN_CHOCK" ? [leak] : []; return { status: anomalies.length ? "anomaly_detected" : "clear", samples_analysed: 144, anomalies }; }
