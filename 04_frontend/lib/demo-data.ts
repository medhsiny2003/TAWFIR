import type { GovernanceRow } from "@/components/leaderboard";
import type { Alert, HistoricalResult, Site } from "@/hooks/useDemoData";

type DemoProfile = {
  id: string;
  flow: number;
  students: number;
  area: number;
  loss: number;
  hasLeak: boolean;
  target_liters_per_person_day?: number;
};

// Representative synthetic values, sized to the enrollment figures in the project brief.
const profiles: DemoProfile[] = [
  { id: "ENS", flow: 8.42, students: 1_000, area: 15_000, loss: 2.1, hasLeak: false },
  { id: "EST_CASA", flow: 12.68, students: 1_500, area: 20_000, loss: 3.8, hasLeak: false },
  { id: "ENSEM", flow: 10.15, students: 1_200, area: 18_000, loss: 4.2, hasLeak: false },
  { id: "EHTP", flow: 6.31, students: 800, area: 12_000, loss: 1.2, hasLeak: false },
  { id: "FS_AIN_CHOCK", flow: 31.74, students: 4_000, area: 30_000, loss: 8.6, hasLeak: true },
  { id: "FSJES_AIN_CHOCK", flow: 27.2, students: 3_500, area: 25_000, loss: 6.4, hasLeak: false },
  { id: "ENSET_MOHAMMEDIA", flow: 8.2, students: 1_000, area: 12_000, loss: 2.6, hasLeak: false },
  { id: "FST_MOHAMMEDIA", flow: 20.66, students: 2_500, area: 25_000, loss: 3.4, hasLeak: false },
  { id: "FSJES_MOHAMMEDIA", flow: 23.96, students: 3_000, area: 20_000, loss: 4.8, hasLeak: false },
  { id: "FLSH_MOHAMMEDIA", flow: 19.79, students: 2_500, area: 20_000, loss: 3.1, hasLeak: false },
  { id: "ENCG_CASABLANCA", flow: 13.75, students: 1_800, area: 18_000, loss: 2.2, hasLeak: false },
  { id: "FLSH_AIN_CHOCK", flow: 18.5, students: 2_200, area: 18_000, loss: 3.0, hasLeak: false },
  { id: "FLSH_BEN_MSIK", flow: 24.2, students: 3_000, area: 22_000, loss: 3.8, hasLeak: false },
  { id: "FSJES_AIN_SEBAA", flow: 20.5, students: 2_500, area: 20_000, loss: 4.1, hasLeak: false },
  { id: "FS_BEN_MSIK", flow: 20.6, students: 2_500, area: 22_000, loss: 3.3, hasLeak: false },
  { id: "FMPC", flow: 34, students: 2_800, area: 35_000, loss: 4.5, hasLeak: false },
  { id: "FMDC", flow: 12.5, students: 1_300, area: 15_000, loss: 2.2, hasLeak: false },
  { id: "ENSAD", flow: 6.5, students: 700, area: 10_000, loss: 2.0, hasLeak: false },
  { id: "ENSAM", flow: 15, students: 1_500, area: 20_000, loss: 3.7, hasLeak: false },
  { id: "CAMPUS_AIN_CHOCK", flow: 80, students: 12_200, area: 120_000, loss: 6.2, hasLeak: false },
  { id: "CAMPUS_ANFA", flow: 46, students: 4_100, area: 60_000, loss: 5.5, hasLeak: false },
  { id: "CAMPUS_BEN_MSIK", flow: 55, students: 5_500, area: 70_000, loss: 5.8, hasLeak: false },
  { id: "CAMPUS_AIN_SEBAA", flow: 43, students: 4_000, area: 55_000, loss: 4.4, hasLeak: false },
  { id: "CAMPUS_MOHAMMEDIA", flow: 74, students: 9_000, area: 100_000, loss: 5.1, hasLeak: false },
  { id: "CITE_UNIVERSITAIRE_AIN_CHOCK", flow: 125, students: 3_000, area: 45_000, loss: 5.9, hasLeak: false, target_liters_per_person_day: 60 },
];

export const DEMO_WATER_RATE_MAD_PER_M3 = 10;
export const DEMO_TARGET_LITERS_PER_STUDENT_DAY = 15;

const names: Record<string, string> = {
  ENS: "École Normale Supérieure",
  EST_CASA: "École Supérieure de Technologie Casablanca",
  ENSEM: "École Nationale Supérieure d’Électricité et de Mécanique",
  EHTP: "École Hassania des Travaux Publics",
  FS_AIN_CHOCK: "Faculté des Sciences Aïn Chock",
  FSJES_AIN_CHOCK: "FSJES Aïn Chock",
  ENSET_MOHAMMEDIA: "ENSET Mohammedia",
  FST_MOHAMMEDIA: "FST Mohammedia",
  FSJES_MOHAMMEDIA: "FSJES Mohammedia",
  FLSH_MOHAMMEDIA: "FLSH Mohammedia",
  ENCG_CASABLANCA: "ENCG Casablanca",
  FLSH_AIN_CHOCK: "FLSH Aïn Chock",
  FLSH_BEN_MSIK: "FLSH Ben M’Sik",
  FSJES_AIN_SEBAA: "FSJES Aïn Sebaâ",
  FS_BEN_MSIK: "Faculté des Sciences Ben M’Sik",
  FMPC: "Faculté de Médecine et de Pharmacie",
  FMDC: "Faculté de Médecine Dentaire",
  ENSAD: "École Nationale d’Art et Design",
  ENSAM: "École Nationale Supérieure des Arts et Métiers",
  CAMPUS_AIN_CHOCK: "Campus Aïn Chock – Hay Hassani",
  CAMPUS_ANFA: "Campus Quartier des Hôpitaux – Anfa",
  CAMPUS_BEN_MSIK: "Campus Ben M’Sik – Moulay Rachid – Sidi Othmane",
  CAMPUS_AIN_SEBAA: "Campus Aïn Sebaâ – Hay Mohammadi",
  CAMPUS_MOHAMMEDIA: "Campus Mohammedia",
  CITE_UNIVERSITAIRE_AIN_CHOCK: "Cité Universitaire Aïn Chock",
};

export const DEMO_SITES: Record<string, Site> = Object.fromEntries(
  profiles.map((profile) => [profile.id, {
    site_id: profile.id,
    flow_lpm: profile.flow,
    timestamp: new Date(Date.UTC(2026, 0, 1, 12)).toISOString(),
    // Ten-second sample volume converted from the representative flow rate.
    volume_liters: Number((profile.flow / 6).toFixed(2)),
    status: profile.hasLeak ? "alert" : "normal",
  }]),
);

export const DEMO_HISTORY: Record<string, Site[]> = Object.fromEntries(
  profiles.map((profile, profileIndex) => [profile.id, Array.from({ length: 24 }, (_, index) => {
    const timestamp = new Date(Date.UTC(2026, 0, 1, index));
    const hour = timestamp.getHours();
    const isNight = hour >= 1 && hour < 5;
    const normalNightFlow = 0.12 + profileIndex * 0.014;
    const leakFlow = profile.hasLeak && isNight
      ? 3.8 + Math.sin(index * 0.8) * 0.45
      : null;
    const averageNightFlow = profile.hasLeak ? 3.8 : normalNightFlow;
    const daytimeMean = Math.max(0.6, (profile.flow * 24 - averageNightFlow * 4) / 20);
    const daytimeShape = daytimeMean * (1 + Math.sin(index * 0.62 + profileIndex) * 0.055);
    const flow = leakFlow ?? (isNight ? normalNightFlow : daytimeShape);
    return {
      site_id: profile.id,
      timestamp: timestamp.toISOString(),
      flow_lpm: Number(flow.toFixed(2)),
      status: leakFlow === null ? "normal" : "alert",
    };
  })]),
);

function scoreBreakdown(profile: DemoProfile, litersPerDay: number): GovernanceRow["breakdown"] {
  // School target: 15 L per person/day; the residence uses a separate occupancy target.
  const litersPerStudent = litersPerDay / profile.students;
  const target = profile.target_liters_per_person_day ?? DEMO_TARGET_LITERS_PER_STUDENT_DAY;
  const efficiency = Math.round(Math.max(0, Math.min(40, (target - litersPerStudent) * 8)));
  const leakManagement = profile.hasLeak ? 35 : 40;
  const lossControl = Math.round(Math.max(0, 20 * (1 - profile.loss / 10)));
  return { efficiency, leak_management: leakManagement, loss_control: lossControl };
}

export const DEMO_LEADERBOARD: GovernanceRow[] = profiles
  .map((profile) => {
    const litersPerDay = Math.round(profile.flow * 60 * 24);
    const breakdown = scoreBreakdown(profile, litersPerDay);
    return {
      profile,
      row: {
        site_id: profile.id,
        name: names[profile.id],
        students: profile.students,
        area_m2: profile.area,
        expected_liters_day: profile.students * (profile.target_liters_per_person_day ?? DEMO_TARGET_LITERS_PER_STUDENT_DAY),
        estimated_liters_day: litersPerDay,
        estimated_loss_liters_day: Math.round(litersPerDay * profile.loss / 100),
        consumption_cost_mad_day: litersPerDay / 1_000 * DEMO_WATER_RATE_MAD_PER_M3,
        loss_rate: profile.loss,
        open_alerts: profile.hasLeak ? 1 : 0,
        score: breakdown.efficiency + breakdown.leak_management + breakdown.loss_control,
        rank: 0,
        breakdown,
      },
    };
  })
  .sort((a, b) => b.row.score - a.row.score)
  .map(({ row }, index) => ({ ...row, rank: index + 1 }));

export function demoHistorical(siteId: string): HistoricalResult {
  const anomalies: Alert[] = (DEMO_HISTORY[siteId] ?? [])
    .filter((point) => point.status === "alert")
    .map((point) => ({
      id: `demo-${siteId}-${point.timestamp}`,
      site_id: siteId,
      type: "Débit nocturne supérieur au seuil",
      flow_lpm: point.flow_lpm,
      timestamp: point.timestamp ?? new Date().toISOString(),
    }));
  return {
    status: anomalies.length > 0 ? "anomaly_detected" : "clear",
    samples_analysed: DEMO_HISTORY[siteId]?.length ?? 24,
    anomalies,
  };
}
