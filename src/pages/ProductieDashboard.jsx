import { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { api } from '../lib/api.js';
import KpiCard from '../components/KpiCard.jsx';

const getal = (n) =>
  n == null ? '—' : new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 }).format(n);

const VERSPILLING_TARGET = 5;
const leegBatch = { productielijn: '', output_kg: '', afgekeurd_kg: '', productie_uren: '' };

// Voorraadstatus: rood onder minimum, oranje binnen 20% erboven, anders groen.
function voorraadStatus(v) {
  const huidig = Number(v.huidige_voorraad);
  const min = Number(v.minimum_voorraad);
  if (huidig < min) return 'rood';
  if (huidig < min * 1.2) return 'oranje';
  return 'groen';
}

const STATUS_RIJ = {
  rood: 'bg-red-50',
  oranje: 'bg-amber-50',
  groen: '',
};
const STATUS_BADGE = {
  rood: 'bg-red-100 text-red-800',
  oranje: 'bg-amber-100 text-amber-800',
  groen: 'bg-green-100 text-green-800',
};

export default function ProductieDashboard() {
  const [batches, setBatches] = useState([]);
  const [voorraad, setVoorraad] = useState([]);
  const [laden, setLaden] = useState(true);
  const [fout, setFout] = useState('');
  const [form, setForm] = useState(leegBatch);
  const [opslaan, setOpslaan] = useState(false);
  const [melding, setMelding] = useState('');
  const [bewerk, setBewerk] = useState({}); // { [id]: waarde }

  async function laad() {
    setLaden(true);
    setFout('');
    try {
      const [b, v] = await Promise.all([api.getBatches(10), api.getVoorraad()]);
      setBatches(b.batches || []);
      setVoorraad(v.voorraad || []);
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

  async function nieuweBatch(e) {
    e.preventDefault();
    setOpslaan(true);
    setMelding('');
    setFout('');
    try {
      const { batch } = await api.voegBatchToe({
        productielijn: form.productielijn,
        output_kg: Number(form.output_kg),
        afgekeurd_kg: form.afgekeurd_kg === '' ? 0 : Number(form.afgekeurd_kg),
        productie_uren: Number(form.productie_uren),
      });
      // Live toevoegen, op max 10 houden (chronologisch).
      setBatches((rij) => [...rij, batch].slice(-10));
      setForm(leegBatch);
      setMelding('Batch toegevoegd.');
    } catch (err) {
      setFout(err.message);
    } finally {
      setOpslaan(false);
    }
  }

  async function bewaarVoorraad(id) {
    const waarde = bewerk[id];
    if (waarde == null || waarde === '') return;
    const vorige = voorraad;
    setVoorraad((rij) =>
      rij.map((v) => (v.id === id ? { ...v, huidige_voorraad: Number(waarde) } : v))
    );
    setBewerk((b) => {
      const kopie = { ...b };
      delete kopie[id];
      return kopie;
    });
    try {
      await api.wijzigVoorraad(id, Number(waarde));
    } catch (err) {
      setFout(err.message);
      setVoorraad(vorige);
    }
  }

  // Afgekeurd per productielijn (aggregatie voor staafgrafiek).
  const afgekeurdPerLijn = useMemo(() => {
    const map = {};
    for (const b of batches) {
      map[b.productielijn] = (map[b.productielijn] || 0) + Number(b.afgekeurd_kg || 0);
    }
    return Object.entries(map).map(([productielijn, afgekeurd_kg]) => ({
      productielijn,
      afgekeurd_kg: Number(afgekeurd_kg.toFixed(1)),
    }));
  }, [batches]);

  const totaalOutput = useMemo(
    () => batches.reduce((s, b) => s + Number(b.output_kg || 0), 0),
    [batches]
  );
  const totaalAfgekeurd = useMemo(
    () => batches.reduce((s, b) => s + Number(b.afgekeurd_kg || 0), 0),
    [batches]
  );
  const totaalUren = useMemo(
    () => batches.reduce((s, b) => s + Number(b.productie_uren || 0), 0),
    [batches]
  );
  const gemVerspilling = totaalOutput > 0 ? (totaalAfgekeurd / totaalOutput) * 100 : 0;
  const gemProductiePerUur = totaalUren > 0 ? totaalOutput / totaalUren : 0;

  const tekorten = voorraad.filter((v) => Number(v.huidige_voorraad) < Number(v.minimum_voorraad));

  if (laden) return <p className="text-cacao-500">Dashboard laden…</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-cacao-900">Productie & Voorraad Dashboard</h1>

      {fout && (
        <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{fout}</div>
      )}

      {/* Alert-banner bij tekorten */}
      {tekorten.length > 0 && (
        <div className="rounded-md border border-red-200 bg-red-100 px-4 py-3 text-sm font-medium text-red-800">
          ⚠️ {tekorten.length} product(en) onder minimumvoorraad:{' '}
          {tekorten.map((t) => t.product).join(', ')}
        </div>
      )}

      {/* KPI-kaarten */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard titel="Totale output" waarde={getal(totaalOutput)} eenheid="kg" />
        <KpiCard
          titel="Productie per uur"
          waarde={getal(gemProductiePerUur)}
          eenheid="kg/uur"
        />
        <KpiCard
          titel="Gem. verspilling"
          waarde={getal(gemVerspilling)}
          eenheid="%"
        />
        <KpiCard titel="Afgekeurd totaal" waarde={getal(totaalAfgekeurd)} eenheid="kg" />
      </div>

      {/* Verspilling per batch */}
      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">
          Verspilling % per batch (laatste {batches.length}) — target {VERSPILLING_TARGET}%
        </h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={batches} margin={{ top: 5, right: 20, bottom: 5, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e9ddd3" />
            <XAxis dataKey="productielijn" tick={{ fontSize: 11 }} stroke="#8a553a" />
            <YAxis tick={{ fontSize: 12 }} stroke="#8a553a" tickFormatter={(v) => `${v}%`} />
            <Tooltip formatter={(v) => [`${getal(v)}%`, 'Verspilling']} />
            <ReferenceLine
              y={VERSPILLING_TARGET}
              stroke="#dc2626"
              strokeDasharray="6 4"
              label={{ value: `${VERSPILLING_TARGET}% target`, fill: '#dc2626', fontSize: 11, position: 'right' }}
            />
            <Line
              type="monotone"
              dataKey="verspilling_pct"
              stroke="#6f432e"
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Productie per uur per batch (US-07: output_kg / productie_uren) */}
      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">
          Productie per uur (kg/uur) per batch
        </h2>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={batches} margin={{ top: 5, right: 20, bottom: 40, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e9ddd3" />
            <XAxis
              dataKey="productielijn"
              tick={{ fontSize: 11 }}
              stroke="#8a553a"
              angle={-25}
              textAnchor="end"
              interval={0}
              height={60}
            />
            <YAxis tick={{ fontSize: 12 }} stroke="#8a553a" tickFormatter={(v) => `${v}`} />
            <Tooltip formatter={(v) => [`${getal(v)} kg/uur`, 'Productie/uur']} />
            <Bar dataKey="productie_per_uur" fill="#6f432e" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Afgekeurd per productielijn */}
      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">
          Afgekeurde kg per productielijn
        </h2>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={afgekeurdPerLijn} margin={{ top: 5, right: 20, bottom: 40, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e9ddd3" />
            <XAxis
              dataKey="productielijn"
              tick={{ fontSize: 11 }}
              stroke="#8a553a"
              angle={-25}
              textAnchor="end"
              interval={0}
              height={60}
            />
            <YAxis tick={{ fontSize: 12 }} stroke="#8a553a" tickFormatter={(v) => `${v} kg`} />
            <Tooltip formatter={(v) => [`${getal(v)} kg`, 'Afgekeurd']} />
            <Bar dataKey="afgekeurd_kg" fill="#a87150" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Batch invoeren */}
      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">Batch invoeren</h2>
        {melding && (
          <div className="mb-3 rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
            {melding}
          </div>
        )}
        <form onSubmit={nieuweBatch} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Productielijn</span>
            <input
              type="text"
              required
              value={form.productielijn}
              onChange={veld('productielijn')}
              placeholder="bijv. Lijn A - Pure"
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Output (kg)</span>
            <input
              type="number"
              step="0.1"
              required
              value={form.output_kg}
              onChange={veld('output_kg')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Afgekeurd (kg)</span>
            <input
              type="number"
              step="0.1"
              value={form.afgekeurd_kg}
              onChange={veld('afgekeurd_kg')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Productie-uren</span>
            <input
              type="number"
              step="0.1"
              required
              value={form.productie_uren}
              onChange={veld('productie_uren')}
              placeholder="bijv. 8"
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
          </label>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={opslaan}
              className="rounded-md bg-cacao-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-cacao-600 disabled:opacity-60"
            >
              {opslaan ? 'Opslaan…' : 'Batch toevoegen'}
            </button>
          </div>
        </form>
      </div>

      {/* Voorraadtabel */}
      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">Voorraad</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-cacao-100 text-cacao-500">
                <th className="py-2 pr-4 font-medium">Product</th>
                <th className="py-2 pr-4 font-medium">Huidige voorraad</th>
                <th className="py-2 pr-4 font-medium">Minimum</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 pr-4 font-medium">Bijwerken</th>
              </tr>
            </thead>
            <tbody>
              {voorraad.map((v) => {
                const status = voorraadStatus(v);
                return (
                  <tr key={v.id} className={`border-b border-cacao-50 ${STATUS_RIJ[status]}`}>
                    <td className="py-2 pr-4 font-medium text-cacao-900">{v.product}</td>
                    <td className="py-2 pr-4">{getal(v.huidige_voorraad)}</td>
                    <td className="py-2 pr-4 text-cacao-500">{getal(v.minimum_voorraad)}</td>
                    <td className="py-2 pr-4">
                      <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[status]}`}>
                        {status === 'rood' ? 'tekort' : status === 'oranje' ? 'laag' : 'ok'}
                      </span>
                    </td>
                    <td className="py-2 pr-4">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          value={bewerk[v.id] ?? ''}
                          placeholder={getal(v.huidige_voorraad)}
                          onChange={(e) =>
                            setBewerk((b) => ({ ...b, [v.id]: e.target.value }))
                          }
                          className="w-28 rounded-md border border-cacao-200 px-2 py-1 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
                        />
                        <button
                          onClick={() => bewaarVoorraad(v.id)}
                          disabled={bewerk[v.id] == null || bewerk[v.id] === ''}
                          className="rounded-md bg-cacao-700 px-3 py-1 text-xs font-medium text-white transition hover:bg-cacao-600 disabled:opacity-40"
                        >
                          Opslaan
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
