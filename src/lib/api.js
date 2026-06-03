// Dunne fetch-wrapper rond de Netlify Functions (/api/*).
import { leesSessie } from './auth.js';

async function verzoek(pad, opties = {}) {
  const res = await fetch(`/api${pad}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opties,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* lege/niet-JSON respons */
  }
  if (!res.ok) {
    const message = (data && data.message) || `Verzoek mislukt (${res.status})`;
    throw new Error(message);
  }
  return data;
}

// Voegt de ingelogde gebruikersnaam toe aan de body (voor auditlog).
function metGebruiker(body = {}) {
  const sessie = leesSessie();
  return { ...body, gebruiker: sessie?.naam || 'onbekend' };
}

export const api = {
  login: (gebruikersnaam, wachtwoord) =>
    verzoek('/auth', {
      method: 'POST',
      body: JSON.stringify({ gebruikersnaam, wachtwoord }),
    }),

  getKpis: () => verzoek('/kpis'),
  voegKpiToe: (snapshot) =>
    verzoek('/kpis', { method: 'POST', body: JSON.stringify(metGebruiker(snapshot)) }),

  getFinancieel: () => verzoek('/financieel'),
  voegFactuurToe: (factuur) =>
    verzoek('/financieel/factuur', {
      method: 'POST',
      body: JSON.stringify(metGebruiker(factuur)),
    }),
  wijzigFactuurStatus: (id, status) =>
    verzoek(`/financieel/factuur/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(metGebruiker({ status })),
    }),

  // Productie & Voorraad
  getBatches: (limit = 10) => verzoek(`/productie/batches?limit=${limit}`),
  voegBatchToe: (batch) =>
    verzoek('/productie/batch', { method: 'POST', body: JSON.stringify(metGebruiker(batch)) }),
  getVoorraad: () => verzoek('/productie/voorraad'),
  wijzigVoorraad: (id, huidige_voorraad) =>
    verzoek(`/productie/voorraad/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(metGebruiker({ huidige_voorraad })),
    }),

  // Verkoop & Marketing
  getCampagnes: () => verzoek('/verkoop/campagnes'),
  voegCampagneToe: (campagne) =>
    verzoek('/verkoop/campagne', {
      method: 'POST',
      body: JSON.stringify(metGebruiker(campagne)),
    }),
  getKlanten: (segment = 'alle') => verzoek(`/verkoop/klanten?segment=${encodeURIComponent(segment)}`),

  // Voorraad toevoegen (o.a. voor CSV-import in het beheerderspaneel)
  voegVoorraadToe: (voorraad) =>
    verzoek('/productie/voorraad', {
      method: 'POST',
      body: JSON.stringify(metGebruiker(voorraad)),
    }),

  // Klantenservice
  getKlachten: () => verzoek('/klantenservice/klachten'),
  voegKlachtToe: (klacht) =>
    verzoek('/klantenservice/klacht', {
      method: 'POST',
      body: JSON.stringify(metGebruiker(klacht)),
    }),
  wijzigKlachtStatus: (id, status) =>
    verzoek(`/klantenservice/klacht/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(metGebruiker({ status })),
    }),

  // Duurzaamheid
  getDuurzaamheid: () => verzoek('/duurzaamheid'),
  voegMetingToe: (meting) =>
    verzoek('/duurzaamheid', {
      method: 'POST',
      body: JSON.stringify(metGebruiker(meting)),
    }),

  // Beheer (admin)
  getGebruikers: () => verzoek('/beheer/gebruikers'),
  voegGebruikerToe: (gebruiker) =>
    verzoek('/beheer/gebruiker', {
      method: 'POST',
      body: JSON.stringify(metGebruiker(gebruiker)),
    }),
  wijzigGebruikerActief: (id, actief) =>
    verzoek(`/beheer/gebruiker/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(metGebruiker({ actief })),
    }),
  verwijderGebruiker: (id) =>
    verzoek(`/beheer/gebruiker/${id}`, {
      method: 'DELETE',
      body: JSON.stringify(metGebruiker({})),
    }),
  getAuditlog: () => verzoek('/beheer/auditlog'),
};

export default api;
