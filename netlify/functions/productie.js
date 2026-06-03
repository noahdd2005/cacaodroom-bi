// netlify/functions/productie.js
// GET   /api/productie/batches        -> laatste batches (incl. verspilling_pct)
// POST  /api/productie/batch          -> nieuwe batch toevoegen
// GET   /api/productie/voorraad       -> voorraadlijst
// PATCH /api/productie/voorraad/:id    -> huidige_voorraad bijwerken
import { supabase, json } from './_supabase.js';

// Padsegmenten ná "productie", bijv. ['voorraad', '3'].
function subpad(event) {
  const delen = (event.path || '').split('/').filter(Boolean);
  const idx = delen.lastIndexOf('productie');
  return idx === -1 ? [] : delen.slice(idx + 1);
}

export const handler = async (event) => {
  const seg = subpad(event);
  const m = event.httpMethod;

  // ---- GET /api/productie/batches ----
  if (m === 'GET' && seg[0] === 'batches') {
    const limiet = Number(event.queryStringParameters?.limit) || 10;
    const { data, error } = await supabase
      .from('batches')
      .select('*')
      .order('datum', { ascending: false })
      .order('id', { ascending: false })
      .limit(limiet);

    if (error) return json(500, { message: 'Databasefout', detail: error.message });

    // Oplopend teruggeven zodat de grafiek chronologisch loopt, en per batch
    // de productie per uur berekenen (US-07: output_kg / productie_uren).
    const batches = [...(data || [])].reverse().map((b) => ({
      ...b,
      productie_per_uur:
        b.productie_uren && Number(b.productie_uren) > 0
          ? Number((Number(b.output_kg) / Number(b.productie_uren)).toFixed(1))
          : null,
    }));
    return json(200, { batches });
  }

  // ---- POST /api/productie/batch ----
  if (m === 'POST' && seg[0] === 'batch') {
    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return json(400, { message: 'Ongeldige JSON' });
    }

    if (!body.productielijn || body.output_kg == null) {
      return json(400, { message: 'Productielijn en output_kg zijn verplicht' });
    }
    if (Number(body.output_kg) <= 0) {
      return json(400, { message: 'output_kg moet groter dan 0 zijn' });
    }
    if (body.productie_uren == null || Number(body.productie_uren) <= 0) {
      return json(400, { message: 'productie_uren moet groter dan 0 zijn' });
    }

    const { data, error } = await supabase
      .from('batches')
      .insert({
        productielijn: body.productielijn,
        datum: body.datum || new Date().toISOString().slice(0, 10),
        output_kg: Number(body.output_kg),
        afgekeurd_kg: body.afgekeurd_kg != null ? Number(body.afgekeurd_kg) : 0,
        productie_uren: Number(body.productie_uren),
      })
      .select() // verspilling_pct wordt door de DB berekend
      .single();

    if (error) return json(500, { message: 'Opslaan mislukt', detail: error.message });

    // Productie per uur meegeven voor directe weergave.
    data.productie_per_uur = Number((Number(data.output_kg) / Number(data.productie_uren)).toFixed(1));

    await supabase
      .from('auditlog')
      .insert({ gebruiker: body.gebruiker || 'onbekend', actie: `Batch ${body.productielijn} ingevoerd` });

    return json(201, { success: true, batch: data });
  }

  // ---- GET /api/productie/voorraad ----
  if (m === 'GET' && seg[0] === 'voorraad' && !seg[1]) {
    const { data, error } = await supabase
      .from('voorraad')
      .select('*')
      .order('product', { ascending: true });

    if (error) return json(500, { message: 'Databasefout', detail: error.message });
    return json(200, { voorraad: data || [] });
  }

  // ---- POST /api/productie/voorraad  (o.a. voor CSV-import) ----
  if (m === 'POST' && seg[0] === 'voorraad' && !seg[1]) {
    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return json(400, { message: 'Ongeldige JSON' });
    }
    if (!body.product || body.huidige_voorraad == null) {
      return json(400, { message: 'Product en huidige_voorraad zijn verplicht' });
    }

    const { data, error } = await supabase
      .from('voorraad')
      .insert({
        product: body.product,
        huidige_voorraad: Number(body.huidige_voorraad),
        minimum_voorraad: body.minimum_voorraad != null ? Number(body.minimum_voorraad) : 0,
      })
      .select()
      .single();

    if (error) return json(500, { message: 'Opslaan mislukt', detail: error.message });

    await supabase
      .from('auditlog')
      .insert({ gebruiker: body.gebruiker || 'onbekend', actie: `Voorraad ${body.product} toegevoegd` });

    return json(201, { success: true, voorraad: data });
  }

  // ---- PATCH /api/productie/voorraad/:id ----
  if (m === 'PATCH' && seg[0] === 'voorraad' && seg[1]) {
    const id = Number(seg[1]);
    if (!Number.isInteger(id)) return json(400, { message: 'Ongeldig voorraad-id' });

    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return json(400, { message: 'Ongeldige JSON' });
    }
    if (body.huidige_voorraad == null || isNaN(Number(body.huidige_voorraad))) {
      return json(400, { message: 'huidige_voorraad (getal) is verplicht' });
    }

    const { data, error } = await supabase
      .from('voorraad')
      .update({
        huidige_voorraad: Number(body.huidige_voorraad),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) return json(500, { message: 'Bijwerken mislukt', detail: error.message });
    if (!data) return json(404, { message: 'Product niet gevonden' });

    await supabase
      .from('auditlog')
      .insert({ gebruiker: body.gebruiker || 'onbekend', actie: `Voorraad #${id} bijgewerkt` });

    return json(200, { success: true, voorraad: data });
  }

  return json(405, { message: 'Methode of route niet ondersteund' });
};
