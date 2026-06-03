// netlify/functions/klantenservice.js
// GET   /api/klantenservice/klachten      -> alle klachten (nieuwste eerst)
// POST  /api/klantenservice/klacht         -> nieuwe klacht toevoegen
// PATCH /api/klantenservice/klacht/:id      -> status wijzigen (open <-> gesloten)
import { supabase, json } from './_supabase.js';

const GELDIGE_STATUS = ['open', 'gesloten'];
const GELDIGE_CATEGORIE = ['levering', 'kwaliteit', 'factuur'];

// Padsegmenten ná "klantenservice", bijv. ['klacht', '3'].
function subpad(event) {
  const delen = (event.path || '').split('/').filter(Boolean);
  const idx = delen.lastIndexOf('klantenservice');
  return idx === -1 ? [] : delen.slice(idx + 1);
}

export const handler = async (event) => {
  const seg = subpad(event);
  const m = event.httpMethod;

  // ---- GET /api/klantenservice/klachten ----
  if (m === 'GET' && seg[0] === 'klachten') {
    const { data, error } = await supabase
      .from('klachten')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) return json(500, { message: 'Databasefout', detail: error.message });
    return json(200, { klachten: data || [] });
  }

  // ---- POST /api/klantenservice/klacht ----
  if (m === 'POST' && seg[0] === 'klacht' && !seg[1]) {
    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return json(400, { message: 'Ongeldige JSON' });
    }

    if (!body.klant) {
      return json(400, { message: 'Klant is verplicht' });
    }
    const categorie = GELDIGE_CATEGORIE.includes(body.categorie) ? body.categorie : 'levering';

    const { data, error } = await supabase
      .from('klachten')
      .insert({
        klant: body.klant,
        categorie,
        omschrijving: body.omschrijving || null,
        status: 'open',
        responstijd_uur: body.responstijd_uur != null ? Number(body.responstijd_uur) : null,
      })
      .select()
      .single();

    if (error) return json(500, { message: 'Opslaan mislukt', detail: error.message });

    await supabase
      .from('auditlog')
      .insert({ gebruiker: body.gebruiker || 'onbekend', actie: `Klacht ${body.klant} geregistreerd` });

    return json(201, { success: true, klacht: data });
  }

  // ---- PATCH /api/klantenservice/klacht/:id ----
  if (m === 'PATCH' && seg[0] === 'klacht' && seg[1]) {
    const id = Number(seg[1]);
    if (!Number.isInteger(id)) return json(400, { message: 'Ongeldig klacht-id' });

    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return json(400, { message: 'Ongeldige JSON' });
    }

    if (!GELDIGE_STATUS.includes(body.status)) {
      return json(400, { message: `Status moet zijn: ${GELDIGE_STATUS.join(', ')}` });
    }

    const { data, error } = await supabase
      .from('klachten')
      .update({ status: body.status })
      .eq('id', id)
      .select()
      .single();

    if (error) return json(500, { message: 'Bijwerken mislukt', detail: error.message });
    if (!data) return json(404, { message: 'Klacht niet gevonden' });

    await supabase
      .from('auditlog')
      .insert({
        gebruiker: body.gebruiker || 'onbekend',
        actie: `Klacht #${id} ${body.status === 'gesloten' ? 'gesloten' : 'heropend'}`,
      });

    return json(200, { success: true, klacht: data });
  }

  return json(405, { message: 'Methode of route niet ondersteund' });
};
