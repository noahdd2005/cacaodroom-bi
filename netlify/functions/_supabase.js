// Gedeelde server-side Supabase client voor alle Netlify Functions.
// Gebruikt de service role key zodat functions data kunnen lezen/schrijven
// ongeacht Row Level Security. Deze key komt NOOIT in de frontendbundle.
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Vangnet voor LOKAAL draaien: `netlify dev` injecteert de .env niet altijd in
// de functions. Daarom lezen we de .env hier zelf in als de variabelen nog
// ontbreken. In productie injecteert Netlify de echte env (en is er geen .env),
// dus dan slaat dit stilletjes over.
let _dotenvGeladen = false;
function laadDotEnvFallback() {
  if (_dotenvGeladen) return;
  _dotenvGeladen = true;
  try {
    const inhoud = readFileSync(join(process.cwd(), '.env'), 'utf8');
    for (const regel of inhoud.split('\n')) {
      const m = regel.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
      if (!m) continue;
      const sleutel = m[1];
      let waarde = m[2].trim().replace(/^["']|["']$/g, ''); // strip quotes
      if (waarde && process.env[sleutel] == null) process.env[sleutel] = waarde;
    }
  } catch {
    /* geen .env aanwezig (bijv. in productie) — prima */
  }
}

// Lazy-initialisatie: we maken de client pas aan bij het EERSTE gebruik, niet
// bij het laden van de module. Anders gooit createClient("supabaseUrl is
// required") tijdens het importeren als de env ontbreekt, crasht de function
// bij het laden en geeft netlify dev een cryptische 404. Nu krijg je in plaats
// daarvan een nette 500 met uitleg.
let _client = null;

function getClient() {
  if (_client) return _client;

  laadDotEnvFallback();

  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      'Supabase-config ontbreekt. Zet SUPABASE_URL en SUPABASE_SERVICE_ROLE_KEY ' +
        '(of VITE_SUPABASE_URL en VITE_SUPABASE_ANON_KEY) in je .env en herstart `netlify dev`.'
    );
  }

  _client = createClient(url, key, { auth: { persistSession: false } });
  return _client;
}

// Proxy zodat bestaande aanroepen (`supabase.from(...)`) blijven werken, maar de
// echte client pas lazy wordt aangemaakt op het moment van gebruik.
export const supabase = new Proxy(
  {},
  {
    get(_target, prop) {
      const client = getClient();
      const waarde = client[prop];
      return typeof waarde === 'function' ? waarde.bind(client) : waarde;
    },
  }
);

// Standaard JSON-response helper.
export function json(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}
