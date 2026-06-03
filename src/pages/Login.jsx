import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { bewaarSessie, routeVoorRol, leesSessie } from '../lib/auth.js';

export default function Login() {
  const navigate = useNavigate();
  const [gebruikersnaam, setGebruikersnaam] = useState('');
  const [wachtwoord, setWachtwoord] = useState('');
  const [fout, setFout] = useState('');
  const [bezig, setBezig] = useState(false);

  // Al ingelogd? Direct doorsturen.
  const bestaande = leesSessie();
  if (bestaande) {
    navigate(routeVoorRol(bestaande.rol), { replace: true });
  }

  async function verstuur(e) {
    e.preventDefault();
    setFout('');
    setBezig(true);
    try {
      const res = await api.login(gebruikersnaam.trim(), wachtwoord);
      bewaarSessie({ rol: res.rol, naam: res.naam });
      navigate(routeVoorRol(res.rol), { replace: true });
    } catch (err) {
      setFout(err.message || 'Inloggen mislukt');
    } finally {
      setBezig(false);
    }
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-cacao-100 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-lg">
        <div className="mb-6 text-center">
          <div className="text-4xl">🍫</div>
          <h1 className="mt-2 text-xl font-bold text-cacao-900">De Cacaodroom BI</h1>
          <p className="text-sm text-cacao-500">Log in om verder te gaan</p>
        </div>

        <form onSubmit={verstuur} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-cacao-700">
              Gebruikersnaam
            </label>
            <input
              type="text"
              value={gebruikersnaam}
              onChange={(e) => setGebruikersnaam(e.target.value)}
              autoComplete="username"
              required
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
              placeholder="bijv. sophie.bakker"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-cacao-700">
              Wachtwoord
            </label>
            <input
              type="password"
              value={wachtwoord}
              onChange={(e) => setWachtwoord(e.target.value)}
              autoComplete="current-password"
              required
              className="w-full rounded-md border border-cacao-200 px-3 py-2 outline-none focus:border-cacao-500 focus:ring-1 focus:ring-cacao-500"
              placeholder="••••••••"
            />
          </div>

          {fout && (
            <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {fout}
            </div>
          )}

          <button
            type="submit"
            disabled={bezig}
            className="w-full rounded-md bg-cacao-700 py-2 font-medium text-white transition hover:bg-cacao-600 disabled:opacity-60"
          >
            {bezig ? 'Bezig met inloggen…' : 'Inloggen'}
          </button>
        </form>
      </div>
    </div>
  );
}
