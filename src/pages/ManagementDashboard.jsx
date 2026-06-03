import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '../lib/api.js';
import KpiCard from '../components/KpiCard.jsx';

const euro = (n) =>
  n == null ? '—' : new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 0 }).format(n);

// Nederlandse datumnotatie: dag-maand-jaar (bijv. 01-06-2026).
const datumNL = (d) =>
  d
    ? new Date(d).toLocaleDateString('nl-NL', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : '—';

const leegFormulier = {
  datum: new Date().toISOString().slice(0, 10),
  omzet: '',
  verspilling_pct: '',
  klanttevredenheid: '',
  openstaande_facturen: '',
};

export default function ManagementDashboard() {
  const [data, setData] = useState(null);
  const [fout, setFout] = useState('');
  const [laden, setLaden] = useState(true);
  const [form, setForm] = useState(leegFormulier);
  const [opslaan, setOpslaan] = useState(false);
  const [melding, setMelding] = useState('');

  async function laad() {
    setLaden(true);
    setFout('');
    try {
      setData(await api.getKpis());
    } catch (err) {
      setFout(err.message);
    } finally {
      setLaden(false);
    }
  }

  useEffect(() => {
    laad();
  }, []);

  async function verstuur(e) {
    e.preventDefault();
    setOpslaan(true);
    setMelding('');
    setFout('');
    try {
      await api.voegKpiToe({
        datum: form.datum,
        omzet: form.omzet === '' ? null : Number(form.omzet),
        verspilling_pct: form.verspilling_pct === '' ? null : Number(form.verspilling_pct),
        klanttevredenheid:
          form.klanttevredenheid === '' ? null : Number(form.klanttevredenheid),
        openstaande_facturen:
          form.openstaande_facturen === '' ? null : Number(form.openstaande_facturen),
      });
      setMelding('KPI-snapshot opgeslagen.');
      setForm(leegFormulier);
      await laad(); // live herladen
    } catch (err) {
      setFout(err.message);
    } finally {
      setOpslaan(false);
    }
  }

  const veld = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  if (laden) return <p className="text-cacao-500">Dashboard laden…</p>;

  const { latest, trends, history } = data || {};

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-cacao-900">Management Dashboard</h1>
        <button
          onClick={() => window.print()}
          className="no-print rounded-md bg-cacao-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-cacao-600"
        >
          Exporteer PDF
        </button>
      </div>

      {fout && (
        <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{fout}</div>
      )}

      {!latest ? (
        <p className="text-cacao-500">Nog geen KPI-data beschikbaar.</p>
      ) : (
        <>
          {/* KPI-kaarten */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              titel="Omzet"
              waarde={euro(latest.omzet)}
              eenheid="€"
              trend={trends.omzet}
              richtingGoed
            />
            <KpiCard
              titel="Verspilling"
              waarde={latest.verspilling_pct}
              eenheid="%"
              trend={trends.verspilling_pct}
              richtingGoed={false}
            />
            <KpiCard
              titel="Klanttevredenheid"
              waarde={latest.klanttevredenheid}
              eenheid="/ 10"
              trend={trends.klanttevredenheid}
              richtingGoed
            />
            <KpiCard
              titel="Openstaande facturen"
              waarde={euro(latest.openstaande_facturen)}
              eenheid="€"
              trend={trends.openstaande_facturen}
              richtingGoed={false}
            />
          </div>

          {/* Omzet lijngrafiek */}
          <div className="print-full rounded-xl bg-white p-5 shadow">
            <h2 className="mb-4 text-lg font-semibold text-cacao-900">
              Omzet (laatste {history.length} snapshots)
            </h2>
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={history} margin={{ top: 5, right: 20, bottom: 60, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e9ddd3" />
                <XAxis
                  dataKey="datum"
                  tickFormatter={datumNL}
                  tick={{ fontSize: 11 }}
                  stroke="#8a553a"
                  angle={-35}
                  textAnchor="end"
                  interval={0}
                  height={70}
                />
                <YAxis
                  tick={{ fontSize: 12 }}
                  stroke="#8a553a"
                  tickFormatter={(v) => `€${euro(v)}`}
                  width={80}
                />
                <Tooltip
                  labelFormatter={datumNL}
                  formatter={(v) => [`€ ${euro(v)}`, 'Omzet']}
                />
                <Line
                  type="monotone"
                  dataKey="omzet"
                  stroke="#6f432e"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}

      {/* Handmatig bijwerken */}
      <div className="no-print rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">KPI handmatig bijwerken</h2>
        {melding && (
          <div className="mb-3 rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
            {melding}
          </div>
        )}
        <form onSubmit={verstuur} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Veld label="Datum" type="date" value={form.datum} onChange={veld('datum')} />
          <Veld label="Omzet (€)" type="number" value={form.omzet} onChange={veld('omzet')} />
          <Veld
            label="Verspilling (%)"
            type="number"
            step="0.1"
            value={form.verspilling_pct}
            onChange={veld('verspilling_pct')}
          />
          <Veld
            label="Klanttevredenheid"
            type="number"
            step="0.1"
            value={form.klanttevredenheid}
            onChange={veld('klanttevredenheid')}
          />
          <Veld
            label="Openst. facturen (€)"
            type="number"
            value={form.openstaande_facturen}
            onChange={veld('openstaande_facturen')}
          />
          <div className="sm:col-span-2 lg:col-span-5">
            <button
              type="submit"
              disabled={opslaan}
              className="rounded-md bg-cacao-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-cacao-600 disabled:opacity-60"
            >
              {opslaan ? 'Opslaan…' : 'Snapshot opslaan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Veld({ label, ...props }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-cacao-700">{label}</span>
      <input
        {...props}
        className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
      />
    </label>
  );
}
