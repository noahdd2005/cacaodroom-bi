import { useEffect, useMemo, useState } from 'react';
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

const getal = (n) =>
  n == null ? '—' : new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 }).format(n);

const NPS_SCORE = 42; // hardcoded conform opdracht
const SLA_TARGET_UUR = 8; // klacht moet binnen 8 uur opgepakt zijn
const CATEGORIEEN = ['levering', 'kwaliteit', 'factuur'];

const STATUS_BADGE = {
  open: 'bg-amber-100 text-amber-800',
  gesloten: 'bg-green-100 text-green-800',
};

const leegKlacht = { klant: '', categorie: 'levering', omschrijving: '', responstijd_uur: '' };

// Maandag 00:00 van de week waarin `d` valt (lokale tijd).
function weekStart(d) {
  const kopie = new Date(d);
  kopie.setHours(0, 0, 0, 0);
  const dag = (kopie.getDay() + 6) % 7; // ma=0 ... zo=6
  kopie.setDate(kopie.getDate() - dag);
  return kopie;
}

// Compacte weeklabels voor de grafiek-as (dag-maand, bijv. 01-06).
function datumKort(d) {
  return new Date(d).toLocaleDateString('nl-NL', { day: '2-digit', month: '2-digit' });
}

// Volledige Nederlandse datum voor de tabel: dag-maand-jaar (bijv. 01-06-2026).
function datumNL(d) {
  return d
    ? new Date(d).toLocaleDateString('nl-NL', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : '—';
}

export default function KlantenserviceDashboard() {
  const [klachten, setKlachten] = useState([]);
  const [laden, setLaden] = useState(true);
  const [fout, setFout] = useState('');
  const [form, setForm] = useState(leegKlacht);
  const [opslaan, setOpslaan] = useState(false);
  const [melding, setMelding] = useState('');

  async function laad() {
    setLaden(true);
    setFout('');
    try {
      const data = await api.getKlachten();
      setKlachten(data.klachten || []);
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

  async function nieuweKlacht(e) {
    e.preventDefault();
    setOpslaan(true);
    setMelding('');
    setFout('');
    try {
      const { klacht } = await api.voegKlachtToe({
        klant: form.klant,
        categorie: form.categorie,
        omschrijving: form.omschrijving || null,
        responstijd_uur: form.responstijd_uur === '' ? null : Number(form.responstijd_uur),
      });
      setKlachten((rij) => [klacht, ...rij]); // live toevoegen (nieuwste eerst)
      setForm(leegKlacht);
      setMelding('Klacht geregistreerd.');
    } catch (err) {
      setFout(err.message);
    } finally {
      setOpslaan(false);
    }
  }

  async function wijzigStatus(id, status) {
    const vorige = klachten;
    setKlachten((rij) => rij.map((k) => (k.id === id ? { ...k, status } : k))); // optimistisch
    try {
      await api.wijzigKlachtStatus(id, status);
    } catch (err) {
      setFout(err.message);
      setKlachten(vorige); // terugdraaien bij fout
    }
  }

  // ---- KPI-berekeningen ----
  const klachtenDezeWeek = useMemo(() => {
    const start = weekStart(new Date());
    return klachten.filter((k) => k.created_at && new Date(k.created_at) >= start).length;
  }, [klachten]);

  const gemResponstijd = useMemo(() => {
    const metTijd = klachten.filter((k) => k.responstijd_uur != null);
    if (metTijd.length === 0) return 0;
    return metTijd.reduce((s, k) => s + Number(k.responstijd_uur), 0) / metTijd.length;
  }, [klachten]);

  const slaNaleving = useMemo(() => {
    const metTijd = klachten.filter((k) => k.responstijd_uur != null);
    if (metTijd.length === 0) return 100;
    const binnen = metTijd.filter((k) => Number(k.responstijd_uur) <= SLA_TARGET_UUR).length;
    return (binnen / metTijd.length) * 100;
  }, [klachten]);

  // Klachten per week (laatste 8 weken) op basis van created_at.
  const perWeek = useMemo(() => {
    const huidigeWeek = weekStart(new Date());
    const buckets = [];
    for (let i = 7; i >= 0; i--) {
      const start = new Date(huidigeWeek);
      start.setDate(start.getDate() - i * 7);
      buckets.push({ start, week: datumKort(start), aantal: 0 });
    }
    for (const k of klachten) {
      if (!k.created_at) continue;
      const ws = weekStart(new Date(k.created_at)).getTime();
      const bucket = buckets.find((b) => b.start.getTime() === ws);
      if (bucket) bucket.aantal += 1;
    }
    return buckets.map(({ week, aantal }) => ({ week, aantal }));
  }, [klachten]);

  if (laden) return <p className="text-cacao-500">Dashboard laden…</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-cacao-900">Klantenservice Dashboard</h1>

      {fout && (
        <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{fout}</div>
      )}

      {/* Rode alert-banner bij trage gemiddelde responstijd */}
      {gemResponstijd > SLA_TARGET_UUR && (
        <div className="rounded-md border border-red-200 bg-red-100 px-4 py-3 text-sm font-medium text-red-800">
          ⚠️ Gemiddelde responstijd is {getal(gemResponstijd)} uur — boven de SLA-norm van{' '}
          {SLA_TARGET_UUR} uur. Onderneem actie.
        </div>
      )}

      {/* KPI-kaarten */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard titel="Klachten deze week" waarde={klachtenDezeWeek} />
        <KpiCard titel="Gem. responstijd" waarde={getal(gemResponstijd)} eenheid="uur" />
        <KpiCard titel="NPS-score" waarde={NPS_SCORE} />
        <KpiCard titel="SLA-naleving" waarde={getal(slaNaleving)} eenheid="%" />
      </div>

      {/* Klachten per week */}
      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">
          Klachten per week (laatste 8 weken)
        </h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={perWeek} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e9ddd3" />
            <XAxis dataKey="week" tick={{ fontSize: 12 }} stroke="#8a553a" />
            <YAxis tick={{ fontSize: 12 }} stroke="#8a553a" allowDecimals={false} />
            <Tooltip formatter={(v) => [`${v}`, 'Klachten']} />
            <Line
              type="monotone"
              dataKey="aantal"
              stroke="#6f432e"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Klachtentabel */}
      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">Klachten</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-cacao-100 text-cacao-500">
                <th className="py-2 pr-4 font-medium">Datum</th>
                <th className="py-2 pr-4 font-medium">Klant</th>
                <th className="py-2 pr-4 font-medium">Categorie</th>
                <th className="py-2 pr-4 font-medium">Omschrijving</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 pr-4 font-medium">Responstijd</th>
                <th className="py-2 pr-4 font-medium">Actie</th>
              </tr>
            </thead>
            <tbody>
              {klachten.map((k) => (
                <tr key={k.id} className="border-b border-cacao-50 align-top">
                  <td className="py-2 pr-4 whitespace-nowrap text-cacao-500">
                    {datumNL(k.created_at)}
                  </td>
                  <td className="py-2 pr-4 font-medium text-cacao-900">{k.klant}</td>
                  <td className="py-2 pr-4">{k.categorie || '—'}</td>
                  <td className="py-2 pr-4 max-w-xs text-cacao-700">{k.omschrijving || '—'}</td>
                  <td className="py-2 pr-4">
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                        STATUS_BADGE[k.status] || 'bg-cacao-100 text-cacao-700'
                      }`}
                    >
                      {k.status}
                    </span>
                  </td>
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {k.responstijd_uur != null ? `${getal(k.responstijd_uur)} u` : '—'}
                  </td>
                  <td className="py-2 pr-4">
                    {k.status === 'open' ? (
                      <button
                        onClick={() => wijzigStatus(k.id, 'gesloten')}
                        className="rounded-md bg-cacao-700 px-3 py-1 text-xs font-medium text-white transition hover:bg-cacao-600"
                      >
                        Sluiten
                      </button>
                    ) : (
                      <button
                        onClick={() => wijzigStatus(k.id, 'open')}
                        className="rounded-md bg-cacao-100 px-3 py-1 text-xs font-medium text-cacao-700 transition hover:bg-cacao-200"
                      >
                        Heropenen
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {klachten.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-4 text-center text-cacao-400">
                    Nog geen klachten geregistreerd.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Klacht registreren */}
      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">Klacht registreren</h2>
        {melding && (
          <div className="mb-3 rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
            {melding}
          </div>
        )}
        <form
          onSubmit={nieuweKlacht}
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
            <span className="mb-1 block text-sm font-medium text-cacao-700">Categorie</span>
            <select
              value={form.categorie}
              onChange={veld('categorie')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            >
              {CATEGORIEEN.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">
              Responstijd (uur)
            </span>
            <input
              type="number"
              step="0.1"
              min="0"
              value={form.responstijd_uur}
              onChange={veld('responstijd_uur')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
          </label>
          <label className="block sm:col-span-2 lg:col-span-1">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Omschrijving</span>
            <input
              type="text"
              value={form.omschrijving}
              onChange={veld('omschrijving')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
          </label>
          <div className="sm:col-span-2 lg:col-span-4">
            <button
              type="submit"
              disabled={opslaan}
              className="rounded-md bg-cacao-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-cacao-600 disabled:opacity-60"
            >
              {opslaan ? 'Opslaan…' : 'Klacht registreren'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
