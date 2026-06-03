// netlify/functions/financieel.js
// GET   /api/financieel                 -> { productlijnen, facturen }
// POST  /api/financieel/factuur         -> nieuwe factuur toevoegen
// PATCH /api/financieel/factuur/:id      -> factuurstatus wijzigen
import { supabase, json } from './_supabase.js';

const GELDIGE_STATUS = ['open', 'betaald', 'te laat'];

// Geeft de padsegmenten ná "financieel" terug, bijv. ['factuur', '123'].
function subpad(event) {
  const pad = event.path || '';
  const delen = pad.split('/').filter(Boolean);
  const idx = delen.lastIndexOf('financieel');
  return idx === -1 ? [] : delen.slice(idx + 1);
}

export const handler = async (event) => {
  const segmenten = subpad(event);

  // ---- GET /api/financieel : productlijnen + facturen ----
  if (event.httpMethod === 'GET' && segmenten.length === 0) {
    const [productlijnenRes, facturenRes] = await Promise.all([
      supabase.from('productlijnen').select('*').order('marge_pct', { ascending: false }),
      supabase.from('facturen').select('*').order('vervaldatum', { ascending: true }),
    ]);

    if (productlijnenRes.error)
      return json(500, { message: 'Databasefout', detail: productlijnenRes.error.message });
    if (facturenRes.error)
      return json(500, { message: 'Databasefout', detail: facturenRes.error.message });

    return json(200, {
      productlijnen: productlijnenRes.data || [],
      facturen: facturenRes.data || [],
    });
  }

  // ---- POST /api/financieel/factuur : nieuwe factuur ----
  if (event.httpMethod === 'POST' && segmenten[0] === 'factuur') {
    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return json(400, { message: 'Ongeldige JSON' });
    }

    if (!body.klant || body.bedrag == null) {
      return json(400, { message: 'Klant en bedrag zijn verplicht' });
    }
    const status = GELDIGE_STATUS.includes(body.status) ? body.status : 'open';

    const { data, error } = await supabase
      .from('facturen')
      .insert({
        klant: body.klant,
        bedrag: Number(body.bedrag),
        vervaldatum: body.vervaldatum || null,
        status,
      })
      .select()
      .single();

    if (error) return json(500, { message: 'Opslaan mislukt', detail: error.message });

    await supabase
      .from('auditlog')
      .insert({ gebruiker: body.gebruiker || 'onbekend', actie: `Nieuwe factuur ${body.klant}` });

    return json(201, { success: true, factuur: data });
  }

  // ---- PATCH /api/financieel/factuur/:id : status wijzigen ----
  if (event.httpMethod === 'PATCH' && segmenten[0] === 'factuur' && segmenten[1]) {
    const id = Number(segmenten[1]);
    if (!Number.isInteger(id)) return json(400, { message: 'Ongeldig factuur-id' });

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
      .from('facturen')
      .update({ status: body.status })
      .eq('id', id)
      .select()
      .single();

    if (error) return json(500, { message: 'Bijwerken mislukt', detail: error.message });
    if (!data) return json(404, { message: 'Factuur niet gevonden' });

    await supabase
      .from('auditlog')
      .insert({
        gebruiker: body.gebruiker || 'onbekend',
        actie: `Factuurstatus #${id} -> ${body.status}`,
      });

    return json(200, { success: true, factuur: data });
  }

  return json(405, { message: 'Methode of route niet ondersteund' });
};
