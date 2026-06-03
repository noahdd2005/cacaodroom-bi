// netlify/functions/beheer.js
// GET    /api/beheer/gebruikers       -> gebruikerslijst (zonder wachtwoord)
// POST   /api/beheer/gebruiker         -> nieuwe gebruiker toevoegen
// PATCH  /api/beheer/gebruiker/:id      -> blokkeren / activeren (actief: true|false)
// DELETE /api/beheer/gebruiker/:id      -> gebruiker verwijderen
// GET    /api/beheer/auditlog          -> laatste 20 auditlog-entries
// POST   /api/beheer/auditlog          -> auditlog-entry toevoegen
// Elke beheersactie schrijft zelf ook een auditlog-regel.
import { supabase, json } from './_supabase.js';

const GELDIGE_ROLLEN = [
  'ceo',
  'cfo',
  'coo',
  'cmo',
  'klantenservice',
  'duurzaamheid',
  'admin',
];

// Velden die we naar de frontend sturen — nooit het wachtwoord.
const PUBLIEKE_VELDEN = 'id, gebruikersnaam, rol, actief, laatste_login';

// Padsegmenten ná "beheer", bijv. ['gebruiker', '3'].
function subpad(event) {
  const delen = (event.path || '').split('/').filter(Boolean);
  const idx = delen.lastIndexOf('beheer');
  return idx === -1 ? [] : delen.slice(idx + 1);
}

async function logActie(gebruiker, actie) {
  await supabase.from('auditlog').insert({ gebruiker: gebruiker || 'onbekend', actie });
}

export const handler = async (event) => {
  const seg = subpad(event);
  const m = event.httpMethod;

  // ---- GET /api/beheer/gebruikers ----
  if (m === 'GET' && seg[0] === 'gebruikers') {
    const { data, error } = await supabase
      .from('gebruikers')
      .select(PUBLIEKE_VELDEN)
      .order('id', { ascending: true });

    if (error) return json(500, { message: 'Databasefout', detail: error.message });
    return json(200, { gebruikers: data || [] });
  }

  // ---- POST /api/beheer/gebruiker ----
  if (m === 'POST' && seg[0] === 'gebruiker' && !seg[1]) {
    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return json(400, { message: 'Ongeldige JSON' });
    }

    if (!body.gebruikersnaam || !body.wachtwoord) {
      return json(400, { message: 'Gebruikersnaam en wachtwoord zijn verplicht' });
    }
    if (!GELDIGE_ROLLEN.includes(body.rol)) {
      return json(400, { message: `Rol moet zijn: ${GELDIGE_ROLLEN.join(', ')}` });
    }

    const { data, error } = await supabase
      .from('gebruikers')
      .insert({
        gebruikersnaam: body.gebruikersnaam,
        wachtwoord: body.wachtwoord, // demo: plaintext, conform bestaande seed
        rol: body.rol,
        actief: true,
      })
      .select(PUBLIEKE_VELDEN)
      .single();

    if (error) {
      // 23505 = unique_violation (gebruikersnaam bestaat al)
      if (error.code === '23505') {
        return json(409, { message: 'Die gebruikersnaam bestaat al' });
      }
      return json(500, { message: 'Opslaan mislukt', detail: error.message });
    }

    await logActie(body.gebruiker, `Gebruiker ${body.gebruikersnaam} (${body.rol}) toegevoegd`);
    return json(201, { success: true, gebruiker: data });
  }

  // ---- PATCH /api/beheer/gebruiker/:id  (blokkeer/activeer) ----
  if (m === 'PATCH' && seg[0] === 'gebruiker' && seg[1]) {
    const id = Number(seg[1]);
    if (!Number.isInteger(id)) return json(400, { message: 'Ongeldig gebruiker-id' });

    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return json(400, { message: 'Ongeldige JSON' });
    }
    if (typeof body.actief !== 'boolean') {
      return json(400, { message: 'Veld "actief" (true/false) is verplicht' });
    }

    const { data, error } = await supabase
      .from('gebruikers')
      .update({ actief: body.actief })
      .eq('id', id)
      .select(PUBLIEKE_VELDEN)
      .single();

    if (error) return json(500, { message: 'Bijwerken mislukt', detail: error.message });
    if (!data) return json(404, { message: 'Gebruiker niet gevonden' });

    await logActie(
      body.gebruiker,
      `Gebruiker ${data.gebruikersnaam} ${body.actief ? 'geactiveerd' : 'geblokkeerd'}`
    );
    return json(200, { success: true, gebruiker: data });
  }

  // ---- DELETE /api/beheer/gebruiker/:id ----
  if (m === 'DELETE' && seg[0] === 'gebruiker' && seg[1]) {
    const id = Number(seg[1]);
    if (!Number.isInteger(id)) return json(400, { message: 'Ongeldig gebruiker-id' });

    let body = {};
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      /* DELETE mag een lege body hebben */
    }

    const { data, error } = await supabase
      .from('gebruikers')
      .delete()
      .eq('id', id)
      .select(PUBLIEKE_VELDEN)
      .single();

    if (error) return json(500, { message: 'Verwijderen mislukt', detail: error.message });
    if (!data) return json(404, { message: 'Gebruiker niet gevonden' });

    await logActie(body.gebruiker, `Gebruiker ${data.gebruikersnaam} verwijderd`);
    return json(200, { success: true, gebruiker: data });
  }

  // ---- GET /api/beheer/auditlog ----
  if (m === 'GET' && seg[0] === 'auditlog') {
    const { data, error } = await supabase
      .from('auditlog')
      .select('*')
      .order('tijdstip', { ascending: false })
      .order('id', { ascending: false })
      .limit(20);

    if (error) return json(500, { message: 'Databasefout', detail: error.message });
    return json(200, { auditlog: data || [] });
  }

  // ---- POST /api/beheer/auditlog ----
  if (m === 'POST' && seg[0] === 'auditlog') {
    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return json(400, { message: 'Ongeldige JSON' });
    }
    if (!body.actie) return json(400, { message: 'Veld "actie" is verplicht' });

    const { data, error } = await supabase
      .from('auditlog')
      .insert({ gebruiker: body.gebruiker || 'onbekend', actie: body.actie })
      .select()
      .single();

    if (error) return json(500, { message: 'Opslaan mislukt', detail: error.message });
    return json(201, { success: true, entry: data });
  }

  return json(405, { message: 'Methode of route niet ondersteund' });
};
