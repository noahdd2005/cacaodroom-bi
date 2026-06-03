import { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { api } from '../lib/api.js';

const getal = (n) =>
  n == null ? '—' : new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 }).format(n);

const CO2_TARGET = 60; // kg CO2 per batch
const PRODUCTLIJNEN = [
  'Pure Chocolade 70%',
  'Melkchocolade Klassiek',
  'Witte Chocolade',
  'Vegan Chocoladereep',
];

const leegMeting = {
  datum: new Date().toISOString().slice(0, 10),
  productlijn: PRODUCTLIJNEN[0],
  co2_uitstoot: '',
  energieverbruik_kwh: '',
  retour_pct: '',
};

function maandLabel(datum) {
  return new Date(datum).toLocaleDateString('nl-NL', { month: 'short', year: '2-digit' });
}

export default function DuurzaamheidDashboard() {
  const [metingen, setMetingen] = useState([]);
  const [laden, setLaden] = useState(true);
  const [fout, setFout] = useState('');
  const [form, setForm] = useState(leegMeting);
  const [opslaan, setOpslaan] = useState(false);
  const [melding, setMelding] = useState('');

  async function laad() {
    setLaden(true);
    setFout('');
    try {
      const data = await api.getDuurzaamheid();
      setMetingen(data.metingen || []);
    } catch (err) {
      setFout(err.message);
    } finally {
      setLaden(false);
    }
  }

  useEffect(() => {
    laad();
  }, []);

  const veld = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function nieuweMeting(e) {
    e.preventDefault();
    setOpslaan(true);
    setMelding('');
    setFout('');
    try {
      const { meting } = await api.voegMetingToe({
        datum: form.datum,
        productlijn: form.productlijn,
        co2_uitstoot: form.co2_uitstoot === '' ? null : Number(form.co2_uitstoot),
        energieverbruik_kwh:
          form.energieverbruik_kwh === '' ? null : Number(form.energieverbruik_kwh),
        retour_pct: form.retour_pct === '' ? null : Number(form.retour_pct),
      });
      // Live toevoegen en chronologisch houden (datum oplopend).
      setMetingen((rij) =>
        [...rij, meting].sort((a, b) => new Date(a.datum) - new Date(b.datum))
      );
      setForm(leegMeting);
      setMelding('Meting toegevoegd.');
    } catch (err) {
      setFout(err.message);
    } finally {
      setOpslaan(false);
    }
  }

  // CO2 per batch/meting (label = productlijn + datum).
  const co2PerBatch = useMemo(
    () =>
      metingen.map((m) => ({
        label: `${m.productlijn.split(' ')[0]} ${maandLabel(m.datum)}`,
        co2_uitstoot: m.co2_uitstoot != null ? Number(m.co2_uitstoot) : 0,
      })),
    [metingen]
  );

  // Energieverbruik per maand (gesommeerd over productlijnen).
  const energiePerMaand = useMemo(() => {
    const map = new Map();
    for (const m of metingen) {
      const sleutel = String(m.datum).slice(0, 7); // YYYY-MM
      const huidig = map.get(sleutel) || { maand: maandLabel(m.datum), kwh: 0 };
      huidig.kwh += Number(m.energieverbruik_kwh || 0);
      map.set(sleutel, huidig);
    }
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, v]) => ({ maand: v.maand, kwh: Number(v.kwh.toFixed(0)) }));
  }, [metingen]);

  // Gemiddeld retourpercentage per productlijn.
  const retourPerLijn = useMemo(() => {
    const map = new Map();
    for (const m of metingen) {
      if (m.retour_pct == null) continue;
      const huidig = map.get(m.productlijn) || { som: 0, n: 0 };
      huidig.som += Number(m.retour_pct);
      huidig.n += 1;
      map.set(m.productlijn, huidig);
    }
    return [...map.entries()].map(([productlijn, { som, n }]) => ({
      productlijn,
      gem_retour: som / n,
    }));
  }, [metingen]);

  function exporteerCsv() {
    const kolommen = [
      'id',
      'datum',
      'productlijn',
      'co2_uitstoot',
      'energieverbruik_kwh',
      'retour_pct',
    ];
    const escape = (waarde) => {
      const s = waarde == null ? '' : String(waarde);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const regels = [
      kolommen.join(','),
      ...metingen.map((m) => kolommen.map((k) => escape(m[k])).join(',')),
    ];
    const blob = new Blob([regels.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'duurzaamheidsdata.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  if (laden) return <p className="text-cacao-500">Dashboard laden…</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-cacao-900">Duurzaamheid Dashboard</h1>
        <button
          onClick={exporteerCsv}
          disabled={metingen.length === 0}
          className="rounded-md bg-cacao-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-cacao-600 disabled:opacity-50"
        >
          Exporteer CSV
        </button>
      </div>

      {fout && (
        <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{fout}</div>
      )}

      {/* CO2 per batch vs target */}
      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">
          CO₂-uitstoot per batch (kg) — target {CO2_TARGET} kg
        </h2>
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={co2PerBatch} margin={{ top: 5, right: 20, bottom: 70, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e9ddd3" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11 }}
              stroke="#8a553a"
              angle={-35}
              textAnchor="end"
              interval={0}
              height={80}
            />
            <YAxis tick={{ fontSize: 12 }} stroke="#8a553a" tickFormatter={(v) => `${v}`} />
            <Tooltip formatter={(v) => [`${getal(v)} kg`, 'CO₂']} />
            <ReferenceLine
              y={CO2_TARGET}
              stroke="#dc2626"
              strokeDasharray="6 4"
              label={{
                value: `${CO2_TARGET} kg target`,
                fill: '#dc2626',
                fontSize: 11,
                position: 'right',
              }}
            />
            <Bar dataKey="co2_uitstoot" fill="#8a553a" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Energieverbruik per maand */}
      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">
          Energieverbruik per maand (kWh)
        </h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={energiePerMaand} margin={{ top: 5, right: 20, bottom: 5, left: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e9ddd3" />
            <XAxis dataKey="maand" tick={{ fontSize: 12 }} stroke="#8a553a" />
            <YAxis
              tick={{ fontSize: 12 }}
              stroke="#8a553a"
              width={70}
              tickFormatter={(v) => new Intl.NumberFormat('nl-NL').format(v)}
            />
            <Tooltip
              formatter={(v) => [`${new Intl.NumberFormat('nl-NL').format(v)} kWh`, 'Energie']}
            />
            <Line
              type="monotone"
              dataKey="kwh"
              stroke="#6f432e"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Retourpercentage per productlijn */}
      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">
          Retourpercentage per productlijn
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-cacao-100 text-cacao-500">
                <th className="py-2 pr-4 font-medium">Productlijn</th>
                <th className="py-2 pr-4 font-medium">Gemiddeld retour %</th>
              </tr>
            </thead>
            <tbody>
              {retourPerLijn.map((r) => (
                <tr key={r.productlijn} className="border-b border-cacao-50">
                  <td className="py-2 pr-4 font-medium text-cacao-900">{r.productlijn}</td>
                  <td className="py-2 pr-4">{getal(r.gem_retour)} %</td>
                </tr>
              ))}
              {retourPerLijn.length === 0 && (
                <tr>
                  <td colSpan={2} className="py-4 text-center text-cacao-400">
                    Nog geen retourdata.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Meting invoeren */}
      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">Meting invoeren</h2>
        {melding && (
          <div className="mb-3 rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
            {melding}
          </div>
        )}
        <form
          onSubmit={nieuweMeting}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
        >
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Datum</span>
            <input
              type="date"
              required
              value={form.datum}
              onChange={veld('datum')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Productlijn</span>
            <input
              type="text"
              required
              list="productlijnen"
              value={form.productlijn}
              onChange={veld('productlijn')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
            <datalist id="productlijnen">
              {PRODUCTLIJNEN.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">CO₂ (kg)</span>
            <input
              type="number"
              step="0.1"
              min="0"
              value={form.co2_uitstoot}
              onChange={veld('co2_uitstoot')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Energie (kWh)</span>
            <input
              type="number"
              step="1"
              min="0"
              value={form.energieverbruik_kwh}
              onChange={veld('energieverbruik_kwh')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Retour %</span>
            <input
              type="number"
              step="0.1"
              min="0"
              value={form.retour_pct}
              onChange={veld('retour_pct')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
          </label>
          <div className="sm:col-span-2 lg:col-span-5">
            <button
              type="submit"
              disabled={opslaan}
              className="rounded-md bg-cacao-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-cacao-600 disabled:opacity-60"
            >
              {opslaan ? 'Opslaan…' : 'Meting toevoegen'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
