import { useEffect, useRef, useState } from 'react';
import Papa from 'papaparse';
import { api } from '../lib/api.js';
import { ROL_LABEL } from '../lib/auth.js';

const ROLLEN = ['ceo', 'cfo', 'coo', 'cmo', 'klantenservice', 'duurzaamheid', 'admin'];

const leegGebruiker = { gebruikersnaam: '', wachtwoord: '', rol: 'klantenservice' };

function datumTijd(d) {
  if (!d) return '—';
  return new Date(d).toLocaleString('nl-NL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function BeheerDashboard() {
  const [gebruikers, setGebruikers] = useState([]);
  const [auditlog, setAuditlog] = useState([]);
  const [laden, setLaden] = useState(true);
  const [fout, setFout] = useState('');
  const [form, setForm] = useState(leegGebruiker);
  const [opslaan, setOpslaan] = useState(false);
  const [melding, setMelding] = useState('');

  // CSV-import
  const [csvType, setCsvType] = useState('klachten');
  const [csvBezig, setCsvBezig] = useState(false);
  const [csvResultaat, setCsvResultaat] = useState('');
  const fileRef = useRef(null);

  async function laad() {
    setLaden(true);
    setFout('');
    try {
      const [g, a] = await Promise.all([api.getGebruikers(), api.getAuditlog()]);
      setGebruikers(g.gebruikers || []);
      setAuditlog(a.auditlog || []);
    } catch (err) {
      setFout(err.message);
    } finally {
      setLaden(false);
    }
  }

  useEffect(() => {
    laad();
  }, []);

  // Auditlog opnieuw ophalen na een beheersactie (server logt elke actie).
  async function herlaadAuditlog() {
    try {
      const a = await api.getAuditlog();
      setAuditlog(a.auditlog || []);
    } catch {
      /* niet kritiek */
    }
  }

  const veld = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function nieuweGebruiker(e) {
    e.preventDefault();
    setOpslaan(true);
    setMelding('');
    setFout('');
    try {
      const { gebruiker } = await api.voegGebruikerToe({
        gebruikersnaam: form.gebruikersnaam,
        wachtwoord: form.wachtwoord,
        rol: form.rol,
      });
      setGebruikers((rij) => [...rij, gebruiker]); // live toevoegen
      setForm(leegGebruiker);
      setMelding('Gebruiker toegevoegd.');
      herlaadAuditlog();
    } catch (err) {
      setFout(err.message);
    } finally {
      setOpslaan(false);
    }
  }

  async function wisselStatus(g) {
    const nieuw = !g.actief;
    const vorige = gebruikers;
    setGebruikers((rij) => rij.map((x) => (x.id === g.id ? { ...x, actief: nieuw } : x)));
    try {
      await api.wijzigGebruikerActief(g.id, nieuw);
      herlaadAuditlog();
    } catch (err) {
      setFout(err.message);
      setGebruikers(vorige);
    }
  }

  async function verwijder(g) {
    if (!window.confirm(`Gebruiker "${g.gebruikersnaam}" definitief verwijderen?`)) return;
    const vorige = gebruikers;
    setGebruikers((rij) => rij.filter((x) => x.id !== g.id));
    try {
      await api.verwijderGebruiker(g.id);
      herlaadAuditlog();
    } catch (err) {
      setFout(err.message);
      setGebruikers(vorige);
    }
  }

  // CSV-upload: parse in de frontend met papaparse, POST rij voor rij naar het
  // juiste API-endpoint (klachten -> klantenservice, voorraad -> productie).
  function startCsvImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvBezig(true);
    setCsvResultaat('');
    setFout('');

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (resultaat) => {
        const rijen = resultaat.data || [];
        let gelukt = 0;
        const fouten = [];

        for (let i = 0; i < rijen.length; i++) {
          const rij = rijen[i];
          try {
            if (csvType === 'klachten') {
              await api.voegKlachtToe({
                klant: rij.klant,
                categorie: rij.categorie || 'levering',
                omschrijving: rij.omschrijving || null,
                responstijd_uur:
                  rij.responstijd_uur != null && rij.responstijd_uur !== ''
                    ? Number(rij.responstijd_uur)
                    : null,
              });
            } else {
              await api.voegVoorraadToe({
                product: rij.product,
                huidige_voorraad: Number(rij.huidige_voorraad),
                minimum_voorraad:
                  rij.minimum_voorraad != null && rij.minimum_voorraad !== ''
                    ? Number(rij.minimum_voorraad)
                    : 0,
              });
            }
            gelukt += 1;
          } catch (err) {
            fouten.push(`Rij ${i + 1}: ${err.message}`);
          }
        }

        setCsvBezig(false);
        setCsvResultaat(
          `${gelukt} van ${rijen.length} rijen geïmporteerd` +
            (fouten.length ? ` — ${fouten.length} fout(en): ${fouten.slice(0, 3).join('; ')}` : '.')
        );
        if (fileRef.current) fileRef.current.value = '';
        herlaadAuditlog();
      },
      error: (err) => {
        setCsvBezig(false);
        setFout(`CSV-fout: ${err.message}`);
      },
    });
  }

  if (laden) return <p className="text-cacao-500">Beheerderspaneel laden…</p>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-cacao-900">Beheerderspaneel</h1>

      {fout && (
        <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{fout}</div>
      )}

      {/* Databronnen-statuskaarten */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl bg-white p-5 shadow">
          <div className="text-sm font-medium text-cacao-500">Supabase</div>
          <div className="mt-2 text-lg font-semibold text-green-700">Actief ✅</div>
          <p className="mt-1 text-xs text-cacao-400">Primaire database (live verbinding).</p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow">
          <div className="text-sm font-medium text-cacao-500">Odoo ERP</div>
          <div className="mt-2 text-lg font-semibold text-amber-700">Gesimuleerd ⚠️</div>
          <p className="mt-1 text-xs text-cacao-400">Koppeling nog niet live — demo-data.</p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow">
          <div className="text-sm font-medium text-cacao-500">CSV-import</div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <select
              value={csvType}
              onChange={(e) => setCsvType(e.target.value)}
              disabled={csvBezig}
              className="rounded-md border border-cacao-200 px-2 py-1 text-sm outline-none focus:border-cacao-500"
            >
              <option value="klachten">Klachten</option>
              <option value="voorraad">Voorraad</option>
            </select>
            <label className="cursor-pointer rounded-md bg-cacao-700 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-cacao-600">
              {csvBezig ? 'Bezig…' : 'Bestand kiezen'}
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                onChange={startCsvImport}
                disabled={csvBezig}
                className="hidden"
              />
            </label>
          </div>
          {csvResultaat && (
            <p className="mt-2 text-xs text-cacao-600">{csvResultaat}</p>
          )}
          <p className="mt-1 text-xs text-cacao-400">
            {csvType === 'klachten'
              ? 'Kolommen: klant, categorie, omschrijving, responstijd_uur'
              : 'Kolommen: product, huidige_voorraad, minimum_voorraad'}
          </p>
        </div>
      </div>

      {/* Gebruikerstabel */}
      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">Gebruikers</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-cacao-100 text-cacao-500">
                <th className="py-2 pr-4 font-medium">Naam</th>
                <th className="py-2 pr-4 font-medium">Rol</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 pr-4 font-medium">Laatste login</th>
                <th className="py-2 pr-4 font-medium">Acties</th>
              </tr>
            </thead>
            <tbody>
              {gebruikers.map((g) => (
                <tr key={g.id} className="border-b border-cacao-50">
                  <td className="py-2 pr-4 font-medium text-cacao-900">{g.gebruikersnaam}</td>
                  <td className="py-2 pr-4">{ROL_LABEL[g.rol] || g.rol}</td>
                  <td className="py-2 pr-4">
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                        g.actief ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {g.actief ? 'actief' : 'geblokkeerd'}
                    </span>
                  </td>
                  <td className="py-2 pr-4 whitespace-nowrap text-cacao-500">
                    {datumTijd(g.laatste_login)}
                  </td>
                  <td className="py-2 pr-4">
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => wisselStatus(g)}
                        className="rounded-md bg-cacao-100 px-3 py-1 text-xs font-medium text-cacao-700 transition hover:bg-cacao-200"
                      >
                        {g.actief ? 'Blokkeren' : 'Activeren'}
                      </button>
                      <button
                        onClick={() => verwijder(g)}
                        className="rounded-md bg-red-100 px-3 py-1 text-xs font-medium text-red-700 transition hover:bg-red-200"
                      >
                        Verwijderen
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {gebruikers.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-4 text-center text-cacao-400">
                    Geen gebruikers.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Gebruiker toevoegen */}
      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">Gebruiker toevoegen</h2>
        {melding && (
          <div className="mb-3 rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
            {melding}
          </div>
        )}
        <form
          onSubmit={nieuweGebruiker}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Naam</span>
            <input
              type="text"
              required
              value={form.gebruikersnaam}
              onChange={veld('gebruikersnaam')}
              placeholder="bijv. anna.jansen"
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Wachtwoord</span>
            <input
              type="password"
              required
              value={form.wachtwoord}
              onChange={veld('wachtwoord')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-cacao-700">Rol</span>
            <select
              value={form.rol}
              onChange={veld('rol')}
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
            >
              {ROLLEN.map((r) => (
                <option key={r} value={r}>
                  {ROL_LABEL[r] || r}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={opslaan}
              className="rounded-md bg-cacao-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-cacao-600 disabled:opacity-60"
            >
              {opslaan ? 'Opslaan…' : 'Gebruiker toevoegen'}
            </button>
          </div>
        </form>
      </div>

      {/* Auditlog */}
      <div className="rounded-xl bg-white p-5 shadow">
        <h2 className="mb-4 text-lg font-semibold text-cacao-900">
          Auditlog (laatste {auditlog.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-cacao-100 text-cacao-500">
                <th className="py-2 pr-4 font-medium">Tijdstip</th>
                <th className="py-2 pr-4 font-medium">Gebruiker</th>
                <th className="py-2 pr-4 font-medium">Actie</th>
              </tr>
            </thead>
            <tbody>
              {auditlog.map((entry) => (
                <tr key={entry.id} className="border-b border-cacao-50">
                  <td className="py-2 pr-4 whitespace-nowrap text-cacao-500">
                    {datumTijd(entry.tijdstip)}
                  </td>
                  <td className="py-2 pr-4 font-medium text-cacao-900">{entry.gebruiker}</td>
                  <td className="py-2 pr-4 text-cacao-700">{entry.actie}</td>
                </tr>
              ))}
              {auditlog.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-4 text-center text-cacao-400">
                    Geen auditlog-entries.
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
