// netlify/functions/verkoop.js
// GET  /api/verkoop/campagnes        -> campagnes (incl. roi_pct)
// POST /api/verkoop/campagne         -> nieuwe campagne toevoegen
// GET  /api/verkoop/klanten          -> klanten gesorteerd op marge (?segment=...)
import { supabase, json } from './_supabase.js';

function subpad(event) {
  const delen = (event.path || '').split('/').filter(Boolean);
  const idx = delen.lastIndexOf('verkoop');
  return idx === -1 ? [] : delen.slice(idx + 1);
}

export const handler = async (event) => {
  const seg = subpad(event);
  const m = event.httpMethod;

  // ---- GET /api/verkoop/campagnes ----
  if (m === 'GET' && seg[0] === 'campagnes') {
    const { data, error } = await supabase
      .from('campagnes')
      .select('*')
      .order('id', { ascending: true });

    if (error) return json(500, { message: 'Databasefout', detail: error.message });
    return json(200, { campagnes: data || [] });
  }

  // ---- POST /api/verkoop/campagne ----
  if (m === 'POST' && seg[0] === 'campagne') {
    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return json(400, { message: 'Ongeldige JSON' });
    }

    if (!body.naam || body.budget == null || body.omzet == null) {
      return json(400, { message: 'Naam, budget en omzet zijn verplicht' });
    }
    if (Number(body.budget) <= 0) {
      return json(400, { message: 'Budget moet groter dan 0 zijn' });
    }

    const { data, error } = await supabase
      .from('campagnes')
      .insert({
        naam: body.naam,
        klantsegment: body.klantsegment || null,
        budget: Number(body.budget),
        omzet: Number(body.omzet),
        periode: body.periode || null,
      })
      .select() // roi_pct wordt door de DB berekend
      .single();

    if (error) return json(500, { message: 'Opslaan mislukt', detail: error.message });

    await supabase
      .from('auditlog')
      .insert({ gebruiker: body.gebruiker || 'onbekend', actie: `Campagne ${body.naam} toegevoegd` });

    return json(201, { success: true, campagne: data });
  }

  // ---- GET /api/verkoop/klanten?segment=... ----
  if (m === 'GET' && seg[0] === 'klanten') {
    const segment = event.queryStringParameters?.segment;

    let query = supabase
      .from('klanten')
      .select('*')
      .order('marge_pct', { ascending: false });

    if (segment && segment !== 'alle') {
      query = query.eq('segment', segment);
    }

    const { data, error } = await query;
    if (error) return json(500, { message: 'Databasefout', detail: error.message });

    return json(200, { klanten: data || [] });
  }

  return json(405, { message: 'Methode of route niet ondersteund' });
};
