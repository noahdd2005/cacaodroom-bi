-- =====================================================================
-- De Cacaodroom — BI Dashboard
-- 01_schema.sql  |  Tabeldefinities
-- Run dit eerst in de Supabase SQL Editor, daarna 02_seed.sql
-- =====================================================================

-- Gebruikers
create table gebruikers (
  id serial primary key,
  gebruikersnaam text unique not null,
  wachtwoord text not null,
  rol text not null, -- 'ceo','cfo','coo','cmo','klantenservice','duurzaamheid','admin'
  actief boolean default true,
  laatste_login timestamptz
);

-- KPI snapshots (management)
create table kpi_snapshots (
  id serial primary key,
  datum date not null,
  omzet numeric,
  verspilling_pct numeric,
  klanttevredenheid numeric,
  openstaande_facturen numeric,
  created_at timestamptz default now()
);

-- Productlijnen
create table productlijnen (
  id serial primary key,
  naam text not null,
  marge_pct numeric,
  updated_at timestamptz default now()
);

-- Batches (productie + verspilling)
create table batches (
  id serial primary key,
  productielijn text not null,
  datum date not null,
  output_kg numeric,
  afgekeurd_kg numeric,
  productie_uren numeric,
  verspilling_pct numeric generated always as (afgekeurd_kg / output_kg * 100) stored,
  created_at timestamptz default now()
);

-- Voorraad
create table voorraad (
  id serial primary key,
  product text not null,
  huidige_voorraad numeric,
  minimum_voorraad numeric,
  updated_at timestamptz default now()
);

-- Facturen
create table facturen (
  id serial primary key,
  klant text not null,
  bedrag numeric,
  vervaldatum date,
  status text default 'open', -- 'open','betaald','te laat'
  created_at timestamptz default now()
);

-- Campagnes
create table campagnes (
  id serial primary key,
  naam text not null,
  klantsegment text, -- 'supermarkt','groothandel','speciaalzaak'
  budget numeric,
  omzet numeric,
  roi_pct numeric generated always as ((omzet - budget) / budget * 100) stored,
  periode text,
  created_at timestamptz default now()
);

-- Klanten
create table klanten (
  id serial primary key,
  naam text not null,
  segment text,
  omzet numeric,
  kosten numeric,
  marge_pct numeric generated always as ((omzet - kosten) / omzet * 100) stored,
  order_frequentie integer
);

-- Klachten
create table klachten (
  id serial primary key,
  klant text not null,
  categorie text, -- 'levering','kwaliteit','factuur'
  omschrijving text,
  status text default 'open', -- 'open','gesloten'
  responstijd_uur numeric,
  created_at timestamptz default now()
);

-- Duurzaamheid
create table duurzaamheid (
  id serial primary key,
  datum date not null,
  co2_uitstoot numeric,
  energieverbruik_kwh numeric,
  retour_pct numeric,
  productlijn text,
  created_at timestamptz default now()
);

-- Auditlog
create table auditlog (
  id serial primary key,
  tijdstip timestamptz default now(),
  gebruiker text,
  actie text
);
