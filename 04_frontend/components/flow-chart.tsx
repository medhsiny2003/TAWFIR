"use client";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
export type Point = { time: string; flow: number };
export function FlowChart({ data, rangeHours, onRangeChange }: { data: Point[]; rangeHours: 6 | 12 | 24; onRangeChange: (value: 6 | 12 | 24) => void }) {
  return <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-xs font-bold uppercase tracking-wider text-sky-600">Historique de consommation</p><h2 className="mt-1 text-lg font-semibold text-slate-800">Évolution du débit</h2><p className="mt-1 text-xs text-slate-500">Mesures horaires · L/min</p></div>
      <div className="flex rounded-xl bg-slate-100 p-1" aria-label="Période affichée">
        {([6, 12, 24] as const).map((hours) => <button key={hours} onClick={() => onRangeChange(hours)} aria-pressed={rangeHours === hours} className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${rangeHours === hours ? "bg-white text-sky-700 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>{hours} h</button>)}
      </div>
    </div>
    <div className="h-[280px] min-w-0 sm:h-[310px]"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{ left: -20, right: 8, top: 8 }}><defs><linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#1890FF" stopOpacity={.26}/><stop offset="95%" stopColor="#1890FF" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#e2e8f0" vertical={false}/><XAxis dataKey="time" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} minTickGap={24}/><YAxis width={58} stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} unit=" L/min"/><Tooltip contentStyle={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "12px" }} formatter={(value) => [`${Number(value).toFixed(2)} L/min`, "Débit simulé"]}/><Area type="monotone" dataKey="flow" stroke="#1890FF" strokeWidth={3} fill="url(#water)" animationDuration={350}/></AreaChart></ResponsiveContainer></div>
  </section>;
}
