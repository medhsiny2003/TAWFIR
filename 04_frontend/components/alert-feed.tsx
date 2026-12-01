import { AlertTriangle, CheckCircle2, Clock3, Droplets } from "lucide-react";
import type { Alert } from "@/hooks/useDemoData";

const siteNames: Record<string, string> = {
  ENS: "ENS",
  EST_CASA: "EST Casablanca",
  ENSEM: "ENSEM",
  EHTP: "EHTP",
  FS_AIN_CHOCK: "Faculté des Sciences Aïn Chock",
  FSJES_AIN_CHOCK: "FSJES Aïn Chock",
};

export function AlertFeed({ alerts }: { alerts: Alert[] }) {
  return <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div className="mb-5 flex items-start justify-between gap-3">
      <div><p className="text-xs font-bold uppercase tracking-wider text-sky-600">Supervision des incidents</p><h2 className="mt-1 text-lg font-semibold text-slate-900">Centre d’alertes</h2></div>
      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${alerts.length ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"}`}>{alerts.length} active{alerts.length === 1 ? "" : "s"}</span>
    </div>
    <div className="max-h-[340px] space-y-3 overflow-y-auto pr-1">
      {alerts.length === 0 ? <div className="rounded-xl border border-dashed border-emerald-200 bg-emerald-50/60 p-6 text-center">
        <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600" aria-hidden="true" />
        <p className="mt-2 text-sm font-semibold text-slate-800">Aucune fuite simulée</p>
        <p className="mt-1 text-xs text-slate-500">Aucune anomalie n’est prévue pour cet établissement.</p>
      </div> : alerts.map((alert) => <article key={alert.id} className="rounded-xl border border-red-200 bg-red-50/70 p-4">
        <div className="flex items-start gap-3">
          <span className="rounded-lg bg-red-100 p-2"><AlertTriangle className="h-5 w-5 animate-pulse text-red-600" aria-hidden="true" /></span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1"><p className="text-sm font-bold text-red-800">Fuite nocturne simulée</p><span className="inline-flex items-center gap-1 text-[11px] text-slate-500"><Clock3 className="h-3 w-3" aria-hidden="true" />{new Date(alert.timestamp).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Casablanca" })}</span></div>
            <p className="mt-1 text-xs font-medium text-slate-700">{siteNames[alert.site_id] ?? alert.site_id}</p>
            <p className="mt-2 text-xs leading-5 text-red-700">{alert.type}. Débit nocturne au-dessus du seuil de 0,5 L/min.</p>
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white/80 px-2.5 py-1.5 font-mono text-xs font-bold text-red-800"><Droplets className="h-3.5 w-3.5" aria-hidden="true" />{alert.flow_lpm.toFixed(2)} L/min</p>
          </div>
        </div>
      </article>)}
    </div>
    <p className="mt-4 text-[11px] leading-4 text-slate-400">Les alertes affichées appartiennent au scénario de démonstration.</p>
  </section>;
}
