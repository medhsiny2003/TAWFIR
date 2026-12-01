export type GovernanceRow = {
  site_id: string;
  name: string;
  students: number;
  area_m2: number;
  expected_liters_day: number;
  estimated_liters_day: number;
  estimated_loss_liters_day: number;
  consumption_cost_mad_day: number;
  loss_rate: number;
  open_alerts: number;
  score: number;
  rank: number;
  breakdown: { efficiency: number; leak_management: number; loss_control: number };
};

export function Leaderboard({ rows, onSelect }: { rows: GovernanceRow[]; onSelect: (siteId: string) => void }) {
  const medals = ["🥇", "🥈", "🥉"];
  const podium = [rows[1], rows[0], rows[2]].filter(Boolean);
  const podiumColor = ["border-slate-300 bg-slate-50", "border-amber-300 bg-amber-50", "border-orange-300 bg-orange-50"];

  return <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div><p className="text-xs font-bold uppercase tracking-[.18em] text-sky-600">Gouvernance de l’eau</p><h2 className="mt-2 text-2xl font-bold">Classement durabilité</h2></div>
      <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs text-slate-600">Score /100 · {rows.length} établissements</span>
    </div>
    <div className="mt-7 grid items-end gap-3 md:grid-cols-3">
      {podium.map((row, index) => <button key={row.site_id} onClick={() => onSelect(row.site_id)} className={`rounded-2xl border p-4 text-left transition hover:-translate-y-1 hover:shadow-md ${podiumColor[index]} ${index === 1 ? "md:min-h-52" : "md:min-h-44"}`}>
        <div className="flex items-center justify-between"><span className="text-3xl">{medals[row.rank - 1]}</span><span className="text-xs font-bold text-slate-500">#{row.rank}</span></div>
        <p className="mt-3 line-clamp-2 min-h-10 text-sm font-semibold">{row.name}</p>
        <p className="mt-1 text-3xl font-black text-slate-900">{row.score}<span className="text-sm font-semibold text-slate-400">/100</span></p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/80"><div className="h-full rounded-full bg-sky-600" style={{ width: `${row.score}%` }} /></div>
        <div className="mt-3 flex justify-between gap-2 text-xs text-slate-600"><span>Pertes {row.loss_rate}%</span><span className="font-bold text-sky-700">{row.consumption_cost_mad_day.toFixed(0)} MAD/j</span></div>
      </button>)}
    </div>
    <div className="mt-7 overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm">
      <thead className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400"><tr><th className="pb-3">Rang</th><th className="pb-3">Établissement</th><th className="pb-3">Score</th><th className="pb-3">Pertes</th><th className="pb-3">Coût consommation</th><th className="pb-3">Alertes</th><th className="pb-3" /></tr></thead>
      <tbody>{rows.map((row) => <tr key={row.site_id} className="border-b border-slate-50 last:border-0">
        <td className="py-3 font-semibold text-slate-500">#{row.rank}</td><td className="py-3 pr-3 font-medium">{row.name}</td>
        <td className="min-w-32 py-3 pr-4"><div className="flex items-center gap-2"><span className="w-7 font-bold text-sky-700">{row.score}</span><div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-sky-500" style={{ width: `${row.score}%` }} /></div></div></td>
        <td className="py-3">{row.loss_rate}%</td><td className="py-3 font-semibold text-slate-700">{row.consumption_cost_mad_day.toFixed(0)} MAD/j</td>
        <td className={row.open_alerts ? "py-3 font-bold text-red-600" : "py-3 text-slate-500"}>{row.open_alerts}</td>
        <td className="py-3 text-right"><button onClick={() => onSelect(row.site_id)} className="whitespace-nowrap font-semibold text-sky-600">Voir la fiche →</button></td>
      </tr>)}</tbody>
    </table></div>
    <p className="mt-3 text-xs text-slate-400">Coût estimé à partir d’un tarif de référence du prototype : 10 MAD/m³.</p>
  </section>;
}
