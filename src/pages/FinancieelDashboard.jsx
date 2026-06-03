import { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '../lib/api.js';

const euro = (n) =>
  n == null ? '—' : new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 0 }).format(n);

// Nederlandse datumnotatie: dag-maand-jaar (bijv. 15-06-2026).
const datumNL = (d) =>
  d
    ? new Date(d).toLocaleDateString('nl-NL', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : '—';

const STATUS_STIJL = {
  open: 'bg-amber-100 text-amber-800',
  betaald: 'bg-green-100 text-green-800',
  'te laat': 'bg-red-100 text-red-800',
};

const leegFactuur = { klant: '', bedrag: '', vervaldatum: '', status: 'open' };

export default function FinancieelDashboard() {
  const [productlijnen, setProductlijnen] = useState([]);
  const [facturen, setFacturen] = useState([]);
  const [laden, setLaden] = useState(true);
  const [fout, setFout] = useState('');
  const [filter, setFilter] = useState('alle');
  const [form, setForm] = useState(leegFactuur);
  const [opslaan, setOpslaan] = useState(false);
  const [melding, setMelding] = useState('');

  async function laad() {
    setLaden(true);
    setFout('');
    try {
      const data = await api.getFinancieel();
      setProductlijnen(data.productlijnen || []);
      setFacturen(data.facturen || []);
    } catch (err) {
      setFout(err.message);
    } finally {
      setLaden(false);
    }
  }

  useEffect(() => {
    laad();
  }, []);

  const zichtbareFacturen = useMemo(() => {
    if (filter === 'alle') return facturen;
    return facturen.filter((f) => f.status === filter);
  }, [facturen, filter]);

  async function nieuweFactuur(e) {
    e.preventDefault();
    setOpslaan(true);
    setMelding('');
    setFout('');
    try {
      const { factuur } = await api.voegFactuurToe({
        klant: form.klant,
        bedrag: Number(form.bedrag),
        vervaldatum: form.vervaldatum || null,
        status: form.status,
      });
      setFacturen((rij) => [...rij, factuur]); // live toevoegen
      setForm(leegFactuur);
      setMelding('Factuur toegevoegd.');
    } catch (err) {
      setFout(err.message);
    } finally {
      setOpslaan(false);
    }
  }

  async function wijzigStatus(id, status) {
    const vorige = facturen;
    setFacturen((rij) => rij.map((f) => (f.id === id ? { ...f, status } : f))); // optimistisch
    try {
      await api.wijzigFactuurStatus(id, status);
    } catch (err) {
      setFout(err.message);
      setFacturen(vorige); // terugdraaien bij fout
    }
  }

  const veld = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  if (laden) return <p className="text-cacao-500">Dashboard laden…</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-cacao-900">Financieel Dashboard</h1>

      {fout && (
        <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{fout}</div>
      )}

      {/* Marge per productlijn */}
      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">Marge per productlijn</h2>
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={productlijnen} margin={{ top: 5, right: 20, bottom: 70, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e9ddd3" />
            <XAxis
              dataKey="naam"
              tick={{ fontSize: 11 }}
              stroke="#8a553a"
              angle={-35}
              textAnchor="end"
              interval={0}
              height={80}
            />
            <YAxis tick={{ fontSize: 12 }} stroke="#8a553a" tickFormatter={(v) => `${v}%`} />
            <Tooltip formatter={(v) => [`${v}%`, 'Marge']} />
            <Bar dataKey="marge_pct" fill="#8a553a" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Facturen */}
      <div className="rounded-xl bg-white p-5 shadow">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-cacao-900">Facturen</h2>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-cacao-500">Filter:</span>
            {['alle', 'open', 'te laat'].map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`rounded-md px-3 py-1 font-medium transition ${
                  filter === s
                    ? 'bg-cacao-700 text-white'
                    : 'bg-cacao-100 text-cacao-700 hover:bg-cacao-200'
                }`}
              >
                {s === 'alle' ? 'Alle' : s === 'open' ? 'Open' : 'Te laat'}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-cacao-100 text-cacao-500">
                <th className="py-2 pr-4 font-medium">Klant</th>
                <th className="py-2 pr-4 font-medium">Bedrag</th>
                <th className="py-2 pr-4 font-medium">Vervaldatum</th>
                <th className="py-2 pr-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {zichtbareFacturen.map((f) => (
                <tr key={f.id} className="border-b border-cacao-50">
                  <td className="py-2 pr-4 font-medium text-cacao-900">{f.klant}</td>
                  <td className="py-2 pr-4">€ {euro(f.bedrag)}</td>
                  <td className="py-2 pr-4">{datumNL(f.vervaldatum)}</td>
                  <td className="py-2 pr-4">
                    <select
                      value={f.status}
                      onChange={(e) => wijzigStatus(f.id, e.target.value)}
                      className={`rounded-md px-2 py-1 text-xs font-medium ${
                        STATUS_STIJL[f.status] || 'bg-cacao-100 text-cacao-700'
                      }`}
                    >
                      <option value="open">open</option>
                      <option value="betaald">betaald</option>
                      <option value="te laat">te laat</option>
                    </select>
                  </td>
                </tr>
              ))}
              {zichtbareFacturen.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-4 text-center text-cacao-400">
                    Geen facturen voor dit filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Nieuwe factuur */}
      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">Nieuwe factuur invoeren</h2>
        {melding && (
          <div className="mb-3 rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
            {melding}
          </div>
        )}
        <form
          onSubmit={nieuweFactuur}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Klant</span>
            <input
              type="text"
              required
              value={form.klant}
              onChange={veld('klant')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Bedrag (€)</span>
            <input
              type="number"
              required
              value={form.bedrag}
              onChange={veld('bedrag')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Vervaldatum</span>
            <input
              type="date"
              value={form.vervaldatum}
              onChange={veld('vervaldatum')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Status</span>
            <select
              value={form.status}
              onChange={veld('status')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            >
              <option value="open">open</option>
              <option value="betaald">betaald</option>
              <option value="te laat">te laat</option>
            </select>
          </label>
          <div className="sm:col-span-2 lg:col-span-4">
            <button
              type="submit"
              disabled={opslaan}
              className="rounded-md bg-cacao-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-cacao-600 disabled:opacity-60"
            >
              {opslaan ? 'Opslaan…' : 'Factuur toevoegen'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
