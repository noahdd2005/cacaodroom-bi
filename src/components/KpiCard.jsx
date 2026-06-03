// KPI-kaart met waarde en trendpijl.
// `richtingGoed` bepaalt of 'up' groen (true) of rood (false) is — bij
// verspilling en openstaande facturen is omhoog juist slecht.
export default function KpiCard({ titel, waarde, eenheid, trend, richtingGoed = true }) {
  const richting = trend?.richting || 'flat';
  const pijl = richting === 'up' ? '↑' : richting === 'down' ? '↓' : '→';

  let kleur = 'text-cacao-400';
  if (richting === 'up') kleur = richtingGoed ? 'text-green-600' : 'text-red-600';
  if (richting === 'down') kleur = richtingGoed ? 'text-red-600' : 'text-green-600';

  return (
    <div className="print-full rounded-xl bg-white p-5 shadow">
      <div className="text-sm font-medium text-cacao-500">{titel}</div>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="text-2xl font-bold text-cacao-900">
          {eenheid === '€' && '€ '}
          {waarde}
          {eenheid && eenheid !== '€' ? ` ${eenheid}` : ''}
        </span>
      </div>
      {trend && (
        <div className={`mt-1 text-sm font-medium ${kleur}`}>
          {pijl} {Math.abs(trend.verschil_pct)}%{' '}
          <span className="text-cacao-400">vs. vorige</span>
        </div>
      )}
    </div>
  );
}
