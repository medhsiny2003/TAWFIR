"use client";

import { useMemo, useState, type ReactNode } from "react";
import { AlertTriangle, Download, Droplets, Gauge, School } from "lucide-react";
import { AlertFeed } from "@/components/alert-feed";
import { FlowChart, type Point } from "@/components/flow-chart";
import { Leaderboard } from "@/components/leaderboard";
import { SiteCard } from "@/components/site-card";
import type { Site } from "@/hooks/useDemoData";
import { useDemoData } from "@/hooks/useDemoData";
import { DEMO_TARGET_LITERS_PER_STUDENT_DAY, DEMO_WATER_RATE_MAD_PER_M3 } from "@/lib/demo-data";

const SCHOOLS = [
  { id: "ENS", name: "École Normale Supérieure", logo: "/brand/ENS-Casablanca.png", students: 1_000, area: 15_000 },
  { id: "EST_CASA", name: "EST Casablanca", logo: "/brand/OIP.webp", students: 1_500, area: 20_000 },
  { id: "ENSEM", name: "ENSEM Casablanca", logo: "/brand/ENSEM-270x300.png", students: 1_200, area: 18_000 },
  { id: "EHTP", name: "École Hassania des TP", logo: "/brand/OIP%20(2).webp", students: 800, area: 12_000 },
  { id: "FS_AIN_CHOCK", name: "Faculté des Sciences Aïn Chock", logo: "/brand/uh2c.png", students: 4_000, area: 30_000 },
  { id: "FSJES_AIN_CHOCK", name: "FSJES Aïn Chock", logo: "/brand/R.png", students: 3_500, area: 25_000 },
] as const;

const EXTENSION_SCHOOLS = [
  { name: "ENSET Mohammedia", subtitle: "École Normale Supérieure de l’Enseignement Technique", logo: "/brand/OIP%20(1).webp" },
  { name: "FST Mohammedia", subtitle: "Faculté des Sciences et Techniques", logo: "/brand/OIP%20(3).webp" },
  { name: "FSJES Mohammedia", subtitle: "Faculté des Sciences Juridiques, Économiques et Sociales", logo: "/brand/OIP%20(4).webp" },
  { name: "FLSH Mohammedia", subtitle: "Faculté des Lettres et des Sciences Humaines", logo: "/brand/OIP%20(5).webp" },
  { name: "ENCG Casablanca", subtitle: "École Nationale de Commerce et de Gestion", logo: "/brand/OIP%20(6).webp" },
];

const CAMPUS = [
  { name: "Campus Aïn Chock – Hay Hassani", detail: "Périmètre principal TAWFIR", icon: "⌂" },
  { name: "Cité Universitaire Aïn Chock", detail: "Extension résidentielle planifiée", icon: "◒" },
  { name: "Campus Quartier des Hôpitaux – Anfa", detail: "Périmètre UH2C extensible", icon: "✚" },
  { name: "Campus Ben M’Sik – Moulay Rachid", detail: "Périmètre UH2C extensible", icon: "◈" },
  { name: "Campus Aïn Sebaâ – Hay Mohammadi", detail: "Périmètre UH2C extensible", icon: "⌁" },
  { name: "Campus Mohammedia", detail: "Périmètre UH2C extensible", icon: "○" },
];

export default function TAWFIR() {
  const monitor = useDemoData();
  const [view, setView] = useState<"home" | "monitor">("home");
  const [selected, setSelected] = useState("ENS");
  const [menu, setMenu] = useState(false);
  const [rangeHours, setRangeHours] = useState<6 | 12 | 24>(24);
  const selectSchool = (id: string) => {
    setSelected(id);
    setMenu(false);
    setView("monitor");
  };

  return (
    <main className="min-h-screen overflow-hidden bg-slate-50 text-slate-900">
      <Header active={view} onNavigate={setView} />
      {view === "home" ? (
        <Home
          leaderboard={monitor.leaderboard}
          alerts={monitor.alerts.length}
          onSelect={selectSchool}
          onMonitor={() => setView("monitor")}
        />
      ) : (
        <Monitor
          monitor={monitor}
          selected={selected}
          menu={menu}
          setMenu={setMenu}
          rangeHours={rangeHours}
          setRangeHours={setRangeHours}
          onSelect={selectSchool}
        />
      )}
      <Footer />
    </main>
  );
}

function Header({ active, onNavigate }: { active: string; onNavigate: (view: "home" | "monitor") => void }) {
  return (
    <header className="sticky top-0 z-40 border-b border-sky-100 bg-white/90 px-4 py-3 backdrop-blur">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3">
        <button onClick={() => onNavigate("home")} className="flex items-center gap-2" aria-label="Accueil TAWFIR">
          <img src="/brand/tawfir.png" alt="TAWFIR" className="h-11 w-11 rounded-xl bg-sky-50 p-1 object-contain" />
          <span className="hidden text-lg font-black tracking-tight sm:block">TAWFIR</span>
        </button>
        <nav className="flex gap-1" aria-label="Navigation principale">
          <NavButton active={active === "home"} onClick={() => onNavigate("home")}>Accueil</NavButton>
          <NavButton active={active === "monitor"} onClick={() => onNavigate("monitor")}>Supervision</NavButton>
        </nav>
        <span className="hidden rounded-full bg-sky-50 px-3 py-2 text-xs font-bold text-sky-700 sm:inline-flex">Prototype · données simulées</span>
      </div>
    </header>
  );
}

function NavButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return <button onClick={onClick} className={`rounded-xl px-3 py-2 text-sm font-semibold sm:px-4 ${active ? "bg-sky-100 text-sky-700" : "text-slate-600 hover:bg-slate-100"}`}>{children}</button>;
}

function Home({ leaderboard, alerts, onSelect, onMonitor }: {
  leaderboard: ReturnType<typeof useDemoData>["leaderboard"];
  alerts: number;
  onSelect: (id: string) => void;
  onMonitor: () => void;
}) {
  const savedLitersDay = leaderboard.reduce((sum, row) => sum + row.estimated_loss_liters_day, 0);
  const savedMadDay = leaderboard.reduce((sum, row) => sum + row.potential_savings_mad_day, 0);
  const averageScore = leaderboard.length
    ? leaderboard.reduce((sum, row) => sum + row.score, 0) / leaderboard.length
    : 0;
  const alertSite = leaderboard.find((row) => row.open_alerts > 0);

  return <>
    <section className="hero-water relative overflow-hidden">
      <div className="water-drop drop-one" /><div className="water-drop drop-two" /><div className="water-ring ring-one" />
      <div className="mx-auto grid max-w-[1440px] gap-10 px-6 py-16 lg:grid-cols-[1.2fr_.8fr] lg:py-24">
        <div className="relative z-10">
          <img src="/brand/tawfir.png" alt="TAWFIR" className="hero-logo h-36 w-36 object-contain sm:h-44 sm:w-44" />
          <p className="mt-7 text-xs font-black uppercase tracking-[.24em] text-sky-700">Université Hassan II de Casablanca · Projet industriel</p>
          <h1 className="mt-4 max-w-3xl text-5xl font-black tracking-tight text-slate-900 sm:text-7xl">L’eau sous <span className="text-[#1890FF]">intelligence.</span></h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">TAWFIR transforme les données de consommation en décisions concrètes : maîtriser les usages, repérer les fuites et mieux préserver l’eau sur les campus.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <button onClick={onMonitor} className="rounded-xl bg-[#1890FF] px-6 py-3.5 font-bold text-white shadow-lg shadow-sky-300/40 transition hover:-translate-y-0.5">Ouvrir la supervision</button>
            <a href="#etablissements" className="rounded-xl border border-sky-200 bg-white/80 px-6 py-3.5 font-bold text-sky-800">Explorer les établissements</a>
          </div>
        </div>
        <div className="relative z-10 self-center rounded-[2rem] border border-white/80 bg-white/80 p-7 shadow-2xl shadow-sky-200/50 backdrop-blur">
          <img src="/brand/uh2c.png" alt="Université Hassan II de Casablanca" className="h-24 w-full object-contain" />
          <p className="mt-7 border-t border-sky-100 pt-6 text-lg font-semibold text-slate-800">« Chaque goutte préservée construit un campus plus durable. »</p>
          <p className="mt-3 text-sm leading-6 text-slate-500">Un prototype de supervision pour les responsables techniques et les communautés universitaires.</p>
        </div>
      </div>
    </section>

    <section className="mx-auto max-w-[1440px] px-5 py-12 sm:px-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon="water" title="Économie potentielle" value={`${savedMadDay.toLocaleString("fr-FR", { maximumFractionDigits: 0 })} MAD/j`} detail={`${savedLitersDay.toLocaleString("fr-FR")} L/j de pertes estimées`} />
        <KpiCard icon="alert" title="Alertes simulées actives" value={String(alerts)} detail={alerts ? "Une fuite nocturne est montrée" : "Aucune anomalie dans le scénario"} alert={alerts > 0} />
        <KpiCard icon="score" title="Score moyen réseau" value={`${averageScore.toFixed(1)}/100`} detail="Moyenne des six fiches" />
        <KpiCard icon="school" title="Établissements suivis" value={`${leaderboard.length}/6`} detail="Données de démonstration" />
      </div>
      <p className="mt-3 text-xs text-slate-500">Estimation illustrative : pertes simulées × {DEMO_WATER_RATE_MAD_PER_M3} MAD/m³. Le repère de consommation est {DEMO_TARGET_LITERS_PER_STUDENT_DAY} L/étudiant/jour. Aucun montant ne provient d’une facture réelle.</p>

      {alertSite && <button onClick={() => onSelect(alertSite.site_id)} className="mt-7 flex w-full flex-col gap-2 rounded-2xl border border-red-300 bg-red-50 p-4 text-left shadow-sm transition hover:border-red-500 hover:shadow-md sm:flex-row sm:items-center sm:justify-between">
        <span><strong className="block text-sm text-red-800">Fuite nocturne simulée · {alertSite.name}</strong><span className="mt-1 block text-sm text-red-700">Débit supérieur au seuil de nuit dans l’historique des 24 h.</span></span>
        <span className="shrink-0 rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white">Voir l’alerte →</span>
      </button>}

      <div className="mt-10"><Leaderboard rows={leaderboard} onSelect={onSelect} /></div>
    </section>

    <section id="etablissements" className="bg-white py-16">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-6">
        <p className="text-xs font-black uppercase tracking-[.18em] text-sky-600">Réseau à superviser</p>
        <h2 className="mt-3 text-3xl font-black">Établissements, campus et résidences</h2>
        <p className="mt-3 max-w-3xl text-slate-500">Les six établissements suivis ont une fiche de démonstration complète. Les écoles dont vous avez ajouté les logos sont également répertoriées; leurs données seront intégrées dès que leurs profils seront renseignés.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SCHOOLS.map((school) => <button key={school.id} onClick={() => onSelect(school.id)} className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-sky-300 hover:shadow-md">
            <img src={school.logo} alt={`Logo ${school.name}`} className="h-12 w-28 object-contain object-left" />
            <h3 className="mt-5 font-bold">{school.name}</h3>
            <p className="mt-1 text-sm text-slate-500">{school.students.toLocaleString("fr-FR")} étudiants · {school.area.toLocaleString("fr-FR")} m²</p>
            <p className="mt-4 text-sm font-bold text-sky-600">Ouvrir la fiche →</p>
          </button>)}
          {EXTENSION_SCHOOLS.map((school) => <article key={school.name} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex h-16 items-center"><img src={school.logo} alt={`Logo ${school.name}`} className="max-h-14 max-w-48 object-contain object-left" /></div>
            <h3 className="mt-4 font-bold text-slate-800">{school.name}</h3>
            <p className="mt-1 min-h-10 text-xs leading-5 text-slate-500">{school.subtitle}</p>
            <span className="mt-3 inline-flex rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800">Données à calibrer</span>
          </article>)}
          {CAMPUS.map((campus) => <article key={campus.name} className="rounded-2xl border border-sky-100 bg-sky-50/60 p-5">
            <span className="text-2xl text-sky-600">{campus.icon}</span><h3 className="mt-4 font-bold">{campus.name}</h3>
            <p className="mt-1 text-sm text-slate-500">{campus.detail}</p><span className="mt-4 inline-block text-xs font-bold text-sky-600">Périmètre d’extension</span>
          </article>)}
        </div>
      </div>
    </section>
  </>;
}

function KpiCard({ icon, title, value, detail, alert = false }: { icon: "water" | "alert" | "score" | "school"; title: string; value: string; detail: string; alert?: boolean }) {
  return <article className={`rounded-2xl border bg-white p-5 shadow-sm ${alert ? "border-red-200" : "border-slate-200"}`}>
    <div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium text-slate-500">{title}</p><p className={`mt-2 text-3xl font-black tracking-tight ${alert ? "text-red-600" : "text-slate-900"}`}>{value}</p></div><KpiIcon name={icon} alert={alert} /></div>
    <p className="mt-3 text-xs text-slate-500">{detail}</p>
  </article>;
}

function KpiIcon({ name, alert }: { name: "water" | "alert" | "score" | "school"; alert: boolean }) {
  const icons = { water: Droplets, alert: AlertTriangle, score: Gauge, school: School };
  const Icon = icons[name];
  return <span className={`rounded-xl p-2.5 ${alert ? "bg-red-50" : "bg-sky-50"}`}><Icon className={`h-5 w-5 ${alert ? "text-red-600" : "text-sky-600"}`} aria-hidden="true" /></span>;
}

function Monitor({ monitor, selected, menu, setMenu, rangeHours, setRangeHours, onSelect }: { monitor: ReturnType<typeof useDemoData>; selected: string; menu: boolean; setMenu: (open: boolean) => void; rangeHours: 6 | 12 | 24; setRangeHours: (value: 6 | 12 | 24) => void; onSelect: (id: string) => void }) {
  const school = SCHOOLS.find((item) => item.id === selected) ?? SCHOOLS[0];
  const site = monitor.sites[selected];
  const score = monitor.leaderboard.find((row) => row.site_id === selected);
  const series = useMemo<Point[]>(() => (monitor.history[selected] ?? []).map((item) => ({
    time: new Date(item.timestamp ?? "2026-01-01T00:00:00Z").toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
    flow: item.flow_lpm,
  })), [monitor.history, selected]);
  const profile = monitor.leaderboard.find((row) => row.site_id === selected);
  const savingLitersDay = profile?.estimated_loss_liters_day ?? 0;
  const savingMadDay = profile?.potential_savings_mad_day ?? 0;
  const visibleSeries = series.slice(-rangeHours);
  const exportCsv = () => {
    const rows = [["heure", "debit_l_min", "statut"], ...(monitor.history[selected] ?? []).map((point) => [
      point.timestamp ?? "",
      point.flow_lpm.toFixed(2),
      point.status === "alert" ? "alerte_simulee" : "normal_simule",
    ])];
    const csv = rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `tawfir-${selected.toLowerCase()}-demo.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };
  const siteCards = <div className="space-y-3">{SCHOOLS.map((item) => <SiteCard
    key={item.id}
    site={monitor.sites[item.id]}
    label={item.name}
    logo={item.logo}
    selected={item.id === selected}
    onSelect={() => onSelect(item.id)}
    onTest={() => void monitor.testHistorical(item.id)}
    testing={monitor.testing === item.id}
    result={monitor.tests[item.id]}
  />)}</div>;

  return <div className="mx-auto grid max-w-[1440px] gap-7 p-4 lg:grid-cols-[310px_minmax(0,1fr)] lg:p-8">
    <aside className="hidden lg:block"><p className="mb-3 text-xs font-bold uppercase tracking-wider text-sky-600">Établissements suivis</p>{siteCards}</aside>
    <section className="min-w-0">
      <button onClick={() => setMenu(!menu)} aria-expanded={menu} className="mb-4 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold lg:hidden">☰ Choisir un établissement</button>
      {menu && <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl lg:hidden">{siteCards}</div>}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-black uppercase tracking-[.18em] text-sky-600">Fiche de supervision · prototype</p><h1 className="mt-2 text-3xl font-black">{school.name}</h1><p className="mt-2 text-sm text-slate-500">{school.students.toLocaleString("fr-FR")} étudiants · {school.area.toLocaleString("fr-FR")} m²</p></div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button onClick={exportCsv} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"><Download className="h-4 w-4" aria-hidden="true" />Exporter CSV</button>
          <button onClick={() => void monitor.testHistorical(selected)} disabled={monitor.testing === selected} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1890FF] px-5 py-3 font-bold text-white shadow-md transition hover:bg-blue-700 disabled:opacity-60">
            {monitor.testing === selected && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
            {monitor.testing === selected ? "Analyse…" : "Analyser les 24 h"}
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Metric value={`${site.flow_lpm.toFixed(2)} L/min`} label="Débit de référence simulé" />
        <Metric value={score ? `${score.score}/100` : "—"} label="Score durabilité" />
        <Metric value={score ? `${score.loss_rate}%` : "—"} label="Pertes estimées" alert={(score?.loss_rate ?? 0) >= 6} />
        <Metric value={score ? String(score.open_alerts) : "0"} label="Alertes simulées" alert={(score?.open_alerts ?? 0) > 0} />
        <Metric value={`${savingMadDay.toLocaleString("fr-FR", { maximumFractionDigits: 0 })} MAD/j`} label="Économie potentielle¹" detail={`${savingLitersDay.toLocaleString("fr-FR")} L/j de pertes estimées`} />
      </div>
      <p className="mt-2 text-right text-xs text-slate-500">¹ Hypothèse de démonstration : {DEMO_WATER_RATE_MAD_PER_M3} MAD/m³.</p>

      {monitor.tests[selected] && <div className={`mt-5 flex items-start gap-3 rounded-2xl border p-4 text-sm ${monitor.tests[selected].status === "anomaly_detected" ? "border-red-300 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
        {monitor.tests[selected].status === "anomaly_detected" ? <span className="animate-pulse text-lg" aria-hidden="true">⚠</span> : <span className="text-lg" aria-hidden="true">✓</span>}
        <div><b>{monitor.tests[selected].status === "anomaly_detected" ? "Fuite nocturne simulée détectée" : "Aucune fuite simulée sur les 24 dernières heures"}</b><p className="mt-1">{monitor.tests[selected].samples_analysed} mesures horaires · Résultat du scénario de démonstration.</p></div>
      </div>}

      <div className="mt-6 grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <FlowChart data={visibleSeries} rangeHours={rangeHours} onRangeChange={setRangeHours} />
        <AlertFeed alerts={monitor.alerts.filter((alert) => alert.site_id === selected)} />
      </div>
      {score && <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold">Composition du score de durabilité</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3"><ScoreBar label="Efficacité de consommation" value={score.breakdown.efficiency} max={40} /><ScoreBar label="Gestion des fuites" value={score.breakdown.leak_management} max={40} /><ScoreBar label="Maîtrise des pertes" value={score.breakdown.loss_control} max={20} /></div>
      </section>}
    </section>
  </div>;
}

function Metric({ value, label, alert = false, detail }: { value: string; label: string; alert?: boolean; detail?: string }) {
  return <article className={`min-w-0 rounded-2xl border bg-white p-4 shadow-sm ${alert ? "border-red-200" : "border-slate-200"}`}><p className={`break-words text-xl font-black ${alert ? "text-red-600" : "text-sky-700"}`}>{value}</p><p className="mt-2 text-sm text-slate-600">{label}</p>{detail && <p className="mt-1 text-xs text-slate-400">{detail}</p>}</article>;
}

function ScoreBar({ label, value, max }: { label: string; value: number; max: number }) {
  return <div><div className="flex justify-between gap-2 text-sm"><span>{label}</span><b>{value}/{max}</b></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#1890FF]" style={{ width: `${(value / max) * 100}%` }} /></div></div>;
}

function Footer() {
  return <footer className="border-t border-slate-200 bg-white"><div className="mx-auto grid max-w-[1440px] gap-5 px-6 py-10 text-sm text-slate-500 sm:grid-cols-3">
    <div><img src="/brand/uh2c.png" alt="UH2C" className="h-12 w-32 object-contain object-left" /><p className="mt-2">Université Hassan II de Casablanca<br />Aïn Chock, Maroc</p></div>
    <div><b className="text-slate-700">TAWFIR</b><p className="mt-2">L’intelligence de l’eau au service des campus durables.</p></div>
    <div><b className="text-slate-700">Prototype de démonstration</b><p className="mt-2">Mesures, scores et estimations financières simulés.</p></div>
  </div></footer>;
}
