"use client";

import { useState } from "react";
import { AlertTriangle, LoaderCircle } from "lucide-react";
import type { HistoricalResult, Site } from "@/hooks/useDemoData";

type Props = {
  site: Site;
  label: string;
  logo?: string;
  selected: boolean;
  onSelect: () => void;
  onTest: () => void;
  testing: boolean;
  result?: HistoricalResult;
};

export function SiteCard({ site, label, logo, selected, onSelect, onTest, testing, result }: Props) {
  const [logoFailed, setLogoFailed] = useState(false);
  const alert = site.status === "alert" || result?.status === "anomaly_detected";

  return (
    <article className={`rounded-2xl border bg-white p-3 shadow-sm transition ${
      alert ? "border-red-500 bg-red-50" : selected ? "border-sky-300 ring-2 ring-sky-100" : "border-slate-200 hover:border-sky-200"
    }`}>
      <button onClick={onSelect} className="flex w-full items-center gap-3 text-left">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5">
          {logo && !logoFailed ? (
            <img src={logo} alt={`Logo ${label}`} className="max-h-full max-w-full object-contain" onError={() => setLogoFailed(true)} />
          ) : (
            <span className="text-xs font-black text-slate-500">{site.site_id.slice(0, 3)}</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <span className="text-left text-sm font-semibold leading-5 text-slate-800">{label}</span>
            {alert ? <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 animate-pulse text-red-600" aria-label="Alerte simulée" /> : <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />}
          </div>
          <p className="technical mt-1 text-xs text-slate-500">{site.flow_lpm.toFixed(2)} L/min · simulé</p>
        </div>
      </button>
      <button onClick={onTest} disabled={testing} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-50 px-2 py-2 text-xs font-semibold text-sky-700 transition hover:bg-sky-100 disabled:opacity-50">
        {testing && <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
        {testing ? "Analyse…" : "Analyser les 24 h"}
      </button>
      {result && <p className={`mt-2 text-[11px] font-medium ${alert ? "text-rose-700" : "text-emerald-700"}`}>
        {alert ? "Fuite nocturne simulée · détectée dans l’historique" : `Aucune fuite simulée · ${result.samples_analysed} mesures`}
      </p>}
    </article>
  );
}
