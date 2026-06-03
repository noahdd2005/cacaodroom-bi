// netlify/functions/auth.js
// POST /api/auth  body: { gebruikersnaam, wachtwoord }
// Checkt tegen de `gebruikers` tabel, werkt laatste_login bij, schrijft auditlog,
// en geeft { success, rol, naam } terug.
import { supabase, json } from './_supabase.js';

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return json(405, { success: false, message: 'Alleen POST toegestaan' });
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return json(400, { success: false, message: 'Ongeldige JSON' });
  }

  const { gebruikersnaam, wachtwoord } = body;
  if (!gebruikersnaam || !wachtwoord) {
    return json(400, {
      success: false,
      message: 'Gebruikersnaam en wachtwoord zijn verplicht',
    });
  }

  // Gebruiker ophalen. Vangt ook ontbrekende Supabase-config op (zie _supabase.js).
  let gebruiker, error;
  try {
    ({ data: gebruiker, error } = await supabase
      .from('gebruikers')
      .select('id, gebruikersnaam, wachtwoord, rol, actief')
      .eq('gebruikersnaam', gebruikersnaam)
      .maybeSingle());
  } catch (err) {
    return json(500, { success: false, message: err.message });
  }

  if (error) {
    return json(500, { success: false, message: 'Databasefout', detail: error.message });
  }

  // Generieke foutmelding (geen onderscheid tussen onbekende user / fout wachtwoord).
  if (!gebruiker || gebruiker.wachtwoord !== wachtwoord) {
    return json(401, {
      success: false,
      message: 'Onjuiste gebruikersnaam of wachtwoord',
    });
  }

  if (!gebruiker.actief) {
    return json(403, {
      success: false,
      message: 'Dit account is gedeactiveerd. Neem contact op met de beheerder.',
    });
  }

  // laatste_login bijwerken + auditlog (best effort).
  const nu = new Date().toISOString();
  await supabase.from('gebruikers').update({ laatste_login: nu }).eq('id', gebruiker.id);
  await supabase
    .from('auditlog')
    .insert({ gebruiker: gebruiker.gebruikersnaam, actie: 'Inloggen dashboard' });

  return json(200, {
    success: true,
    rol: gebruiker.rol,
    naam: gebruiker.gebruikersnaam,
  });
};
