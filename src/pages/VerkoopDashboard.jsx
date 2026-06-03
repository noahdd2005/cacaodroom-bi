import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { api } from '../lib/api.js';

const euro = (n) =>
  n == null ? '—' : new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 0 }).format(n);

const SEGMENTEN = ['supermarkt', 'groothandel', 'speciaalzaak'];
const leegCampagne = { naam: '', klantsegment: 'supermarkt', budget: '', omzet: '', periode: '' };

export default function VerkoopDashboard() {
  const [campagnes, setCampagnes] = useState([]);
  const [klanten, setKlanten] = useState([]);
  const [segmentFilter, setSegmentFilter] = useState('alle');
  const [laden, setLaden] = useState(true);
  const [fout, setFout] = useState('');
  const [form, setForm] = useState(leegCampagne);
  const [opslaan, setOpslaan] = useState(false);
  const [melding, setMelding] = useState('');

  async function laadCampagnes() {
    const data = await api.getCampagnes();
    setCampagnes(data.campagnes || []);
  }

  async function laadKlanten(segment) {
    const data = await api.getKlanten(segment);
    setKlanten((data.klanten || []).slice(0, 10)); // top 10 op marge
  }

  // Eerste keer alles laden.
  useEffect(() => {
    (async () => {
      setLaden(true);
      setFout('');
      try {
        await Promise.all([laadCampagnes(), laadKlanten('alle')]);
      } catch (err) {
        setFout(err.message);
      } finally {
        setLaden(false);
      }
    })();
  }, []);

  // Klanten opnieuw ophalen wanneer het segmentfilter wijzigt.
  useEffect(() => {
    if (laden) return; // initiële load doet dit al
    laadKlanten(segmentFilter).catch((err) => setFout(err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segmentFilter]);

  const veld = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function nieuweCampagne(e) {
    e.preventDefault();
    setOpslaan(true);
    setMelding('');
    setFout('');
    try {
      const { campagne } = await api.voegCampagneToe({
        naam: form.naam,
        klantsegment: form.klantsegment,
        budget: Number(form.budget),
        omzet: Number(form.omzet),
        periode: form.periode || null,
      });
      setCampagnes((rij) => [...rij, campagne]); // grafiek + tabel live
      setForm(leegCampagne);
      setMelding('Campagne toegevoegd.');
    } catch (err) {
      setFout(err.message);
    } finally {
      setOpslaan(false);
    }
  }

  if (laden) return <p className="text-cacao-500">Dashboard laden…</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-cacao-900">Verkoop & Marketing Dashboard</h1>

      {fout && (
        <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{fout}</div>
      )}

      {/* Campagne-effectiviteit: budget vs omzet */}
      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">
          Campagne-effectiviteit: budget vs. omzet
        </h2>
        <ResponsiveContainer width="100%" height={340}>
          <BarChart data={campagnes} margin={{ top: 5, right: 20, bottom: 80, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e9ddd3" />
            <XAxis
              dataKey="naam"
              tick={{ fontSize: 11 }}
              stroke="#8a553a"
              angle={-35}
              textAnchor="end"
              interval={0}
              height={90}
            />
            <YAxis tick={{ fontSize: 12 }} stroke="#8a553a" tickFormatter={(v) => `€${euro(v)}`} width={80} />
            <Tooltip formatter={(v, naam) => [`€ ${euro(v)}`, naam === 'budget' ? 'Budget' : 'Omzet']} />
            <Legend />
            <Bar dataKey="budget" name="Budget" fill="#bd9173" radius={[4, 4, 0, 0]} />
            <Bar dataKey="omzet" name="Omzet" fill="#6f432e" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Nieuwe campagne */}
      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">Nieuwe campagne toevoegen</h2>
        {melding && (
          <div className="mb-3 rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
            {melding}
          </div>
        )}
        <form onSubmit={nieuweCampagne} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Naam</span>
            <input
              type="text"
              required
              value={form.naam}
              onChange={veld('naam')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Klantsegment</span>
            <select
              value={form.klantsegment}
              onChange={veld('klantsegment')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            >
              {SEGMENTEN.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Budget (€)</span>
            <input
              type="number"
              required
              value={form.budget}
              onChange={veld('budget')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Omzet (€)</span>
            <input
              type="number"
              required
              value={form.omzet}
              onChange={veld('omzet')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Periode</span>
            <input
              type="text"
              value={form.periode}
              onChange={veld('periode')}
              placeholder="bijv. Q3 2026"
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
          </label>
          <div className="sm:col-span-2 lg:col-span-5">
            <button
              type="submit"
              disabled={opslaan}
              className="rounded-md bg-cacao-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-cacao-600 disabled:opacity-60"
            >
              {opslaan ? 'Opslaan…' : 'Campagne toevoegen'}
            </button>
          </div>
        </form>
      </div>

      {/* Klantenwinstgevendheid */}
      <div className="rounded-xl bg-white p-5 shadow">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-cacao-900">
            Klantenwinstgevendheid — top 10 op marge
          </h2>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-cacao-500">Segment:</span>
            <select
              value={segmentFilter}
              onChange={(e) => setSegmentFilter(e.target.value)}
              className="rounded-md border border-cacao-200 px-3 py-1 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            >
              <option value="alle">Alle</option>
              {SEGMENTEN.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-cacao-100 text-cacao-500">
                <th className="py-2 pr-4 font-medium">Klant</th>
                <th className="py-2 pr-4 font-medium">Segment</th>
                <th className="py-2 pr-4 font-medium">Omzet</th>
                <th className="py-2 pr-4 font-medium">Kosten</th>
                <th className="py-2 pr-4 font-medium">Marge %</th>
                <th className="py-2 pr-4 font-medium">Orderfreq.</th>
              </tr>
            </thead>
            <tbody>
              {klanten.map((k) => (
                <tr key={k.id} className="border-b border-cacao-50">
                  <td className="py-2 pr-4 font-medium text-cacao-900">{k.naam}</td>
                  <td className="py-2 pr-4 text-cacao-500">{k.segment}</td>
                  <td className="py-2 pr-4">€ {euro(k.omzet)}</td>
                  <td className="py-2 pr-4">€ {euro(k.kosten)}</td>
                  <td className="py-2 pr-4 font-medium text-cacao-900">
                    {k.marge_pct != null ? `${Number(k.marge_pct).toFixed(1)}%` : '—'}
                  </td>
                  <td className="py-2 pr-4">{k.order_frequentie ?? '—'}</td>
                </tr>
              ))}
              {klanten.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-4 text-center text-cacao-400">
                    Geen klanten voor dit segment.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
