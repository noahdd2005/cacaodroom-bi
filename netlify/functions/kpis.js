// netlify/functions/kpis.js
// GET  /api/kpis  -> { latest, previous, trends, history }  (laatste 14 snapshots)
// POST /api/kpis  body: { datum, omzet, verspilling_pct, klanttevredenheid,
//                         openstaande_facturen }  -> nieuwe snapshot toevoegen
import { supabase, json } from './_supabase.js';

const VELDEN = ['omzet', 'verspilling_pct', 'klanttevredenheid', 'openstaande_facturen'];

function berekenTrends(latest, previous) {
  const trends = {};
  for (const veld of VELDEN) {
    if (!latest || previous == null || previous[veld] == null || latest[veld] == null) {
      trends[veld] = { richting: 'flat', verschil: 0, verschil_pct: 0 };
      continue;
    }
    const verschil = Number(latest[veld]) - Number(previous[veld]);
    const verschil_pct = previous[veld] != 0 ? (verschil / Number(previous[veld])) * 100 : 0;
    trends[veld] = {
      richting: verschil > 0 ? 'up' : verschil < 0 ? 'down' : 'flat',
      verschil: Number(verschil.toFixed(2)),
      verschil_pct: Number(verschil_pct.toFixed(1)),
    };
  }
  return trends;
}

export const handler = async (event) => {
  if (event.httpMethod === 'GET') {
    const { data, error } = await supabase
      .from('kpi_snapshots')
      .select('*')
      .order('datum', { ascending: false })
      .limit(14);

    if (error) return json(500, { message: 'Databasefout', detail: error.message });

    const rijen = data || [];
    const latest = rijen[0] || null;
    const previous = rijen[1] || null;
    const history = [...rijen].reverse(); // oplopend voor de grafiek

    return json(200, {
      latest,
      previous,
      trends: berekenTrends(latest, previous),
      history,
    });
  }

  if (event.httpMethod === 'POST') {
    let body;
    try {
      body = JSON.parse(event.body || '{}');
    } catch {
      return json(400, { message: 'Ongeldige JSON' });
    }

    const rij = {
      datum: body.datum || new Date().toISOString().slice(0, 10),
      omzet: body.omzet != null ? Number(body.omzet) : null,
      verspilling_pct: body.verspilling_pct != null ? Number(body.verspilling_pct) : null,
      klanttevredenheid:
        body.klanttevredenheid != null ? Number(body.klanttevredenheid) : null,
      openstaande_facturen:
        body.openstaande_facturen != null ? Number(body.openstaande_facturen) : null,
    };

    const { data, error } = await supabase
      .from('kpi_snapshots')
      .insert(rij)
      .select()
      .single();

    if (error) return json(500, { message: 'Opslaan mislukt', detail: error.message });

    await supabase
      .from('auditlog')
      .insert({ gebruiker: body.gebruiker || 'onbekend', actie: 'KPI handmatig bijgewerkt' });

    return json(201, { success: true, snapshot: data });
  }

  return json(405, { message: 'Methode niet toegestaan' });
};
