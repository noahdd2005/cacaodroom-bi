// Eenvoudige client-side sessie via localStorage.
// (Demo-niveau: voor productie wil je echte tokens/JWT.)

const SLEUTEL = 'cacaodroom.sessie';

// Welk dashboard hoort bij welke rol.
export const ROL_ROUTE = {
  ceo: '/management',
  cfo: '/financieel',
  coo: '/productie',
  cmo: '/verkoop',
  klantenservice: '/klantenservice',
  duurzaamheid: '/duurzaamheid',
  admin: '/beheer',
};

export const ROL_LABEL = {
  ceo: 'CEO',
  cfo: 'CFO',
  coo: 'COO',
  cmo: 'CMO',
  klantenservice: 'Klantenservice',
  duurzaamheid: 'Duurzaamheid',
  admin: 'Beheerder',
};

export function bewaarSessie({ rol, naam }) {
  localStorage.setItem(SLEUTEL, JSON.stringify({ rol, naam }));
}

export function leesSessie() {
  try {
    const raw = localStorage.getItem(SLEUTEL);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function wisSessie() {
  localStorage.removeItem(SLEUTEL);
}

export function isIngelogd() {
  return !!leesSessie();
}

export function routeVoorRol(rol) {
  return ROL_ROUTE[rol] || '/management';
}
