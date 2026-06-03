// netlify/functions/duurzaamheid.js
// GET  /api/duurzaamheid   -> alle duurzaamheidsmetingen (oudste eerst, voor grafieken)
// POST /api/duurzaamheid   -> nieuwe meting toevoegen
import { supabase, json } from './_supabase.js';

// Padsegmenten ná "duurzaamheid".
function subpad(event) {
  const delen = (event.path || '').split('/').filter(Boolean);
  const idx = delen.lastIndexOf('duurzaamheid');
  return idx === -1 ? [] : delen.slice(idx + 1);
}

export const handler = async (event) => {
  const seg = subpad(event);
  const m = event.httpMethod;

  // ---- GET /api/duurzaamheid ----
  if (m === 'GET' && seg.length === 0) {
    const { data, error } = await supabase
      .from('duurzaamheid')
      .select('*')
      .order('datum', { ascending: true })
      .order('id', { ascending: true });

    if (error) return json(500, { message: 'Databasefout', detail: error.message });
    return json(200, { metingen: data || [] });
  }

  // ---- POST /api/duurzaamheid ----
  if (m === 'POST' && seg.length === 0) {
    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return json(400, { message: 'Ongeldige JSON' });
    }

    if (!body.datum || !body.productlijn) {
      return json(400, { message: 'Datum en productlijn zijn verplicht' });
    }

    const { data, error } = await supabase
      .from('duurzaamheid')
      .insert({
        datum: body.datum,
        productlijn: body.productlijn,
        co2_uitstoot: body.co2_uitstoot != null ? Number(body.co2_uitstoot) : null,
        energieverbruik_kwh:
          body.energieverbruik_kwh != null ? Number(body.energieverbruik_kwh) : null,
        retour_pct: body.retour_pct != null ? Number(body.retour_pct) : null,
      })
      .select()
      .single();

    if (error) return json(500, { message: 'Opslaan mislukt', detail: error.message });

    await supabase
      .from('auditlog')
      .insert({
        gebruiker: body.gebruiker || 'onbekend',
        actie: `Duurzaamheidsmeting ${body.productlijn} toegevoegd`,
      });

    return json(201, { success: true, meting: data });
  }

  return json(405, { message: 'Methode of route niet ondersteund' });
};
