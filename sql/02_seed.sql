-- =====================================================================
-- De Cacaodroom — BI Dashboard
-- 02_seed.sql  |  Realistische seed-data (>= 10 rijen per tabel)
-- Run dit NA 01_schema.sql in de Supabase SQL Editor.
-- Let op: gegenereerde kolommen (verspilling_pct, roi_pct, marge_pct)
--         worden automatisch berekend en niet meegegeven in de INSERTs.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Gebruikers  (wachtwoorden hier in plaintext als demo; vervang door hashes)
-- ---------------------------------------------------------------------
insert into gebruikers (gebruikersnaam, wachtwoord, rol, actief, laatste_login) values
  ('sophie.bakker',   'ceo123',     'ceo',            true,  '2026-05-30 08:12:00+02'),
  ('mark.devries',    'cfo123',     'cfo',            true,  '2026-05-31 09:05:00+02'),
  ('lotte.jansen',    'coo123',     'coo',            true,  '2026-06-01 07:48:00+02'),
  ('daan.smit',       'cmo123',     'cmo',            true,  '2026-06-01 10:22:00+02'),
  ('emma.visser',     'ks123',      'klantenservice', true,  '2026-06-02 08:30:00+02'),
  ('tom.meijer',      'ks456',      'klantenservice', true,  '2026-06-02 09:15:00+02'),
  ('noor.dekker',     'duur123',    'duurzaamheid',   true,  '2026-06-01 11:00:00+02'),
  ('ruben.bos',       'admin123',   'admin',          true,  '2026-06-02 07:00:00+02'),
  ('julia.peters',    'cfo456',     'cfo',            false, '2026-03-15 14:00:00+01'),
  ('liam.hendriks',   'coo456',     'coo',            true,  '2026-05-29 16:40:00+02'),
  ('sara.willems',    'cmo456',     'cmo',            true,  '2026-05-28 13:10:00+02'),
  ('finn.koster',     'duur456',    'duurzaamheid',   false, '2026-02-20 10:00:00+01');

-- ---------------------------------------------------------------------
-- KPI snapshots (maandelijkse management-snapshots)
-- ---------------------------------------------------------------------
insert into kpi_snapshots (datum, omzet, verspilling_pct, klanttevredenheid, openstaande_facturen) values
  ('2025-07-01', 412000, 6.8, 7.9, 84000),
  ('2025-08-01', 398500, 7.2, 7.7, 91000),
  ('2025-09-01', 455000, 6.1, 8.1, 76000),
  ('2025-10-01', 478000, 5.9, 8.2, 69000),
  ('2025-11-01', 612000, 5.4, 8.4, 102000),
  ('2025-12-01', 845000, 5.1, 8.6, 134000),
  ('2026-01-01', 421000, 6.5, 8.0, 88000),
  ('2026-02-01', 489000, 6.2, 8.1, 73000),
  ('2026-03-01', 503000, 5.7, 8.3, 67000),
  ('2026-04-01', 521000, 5.5, 8.4, 71000),
  ('2026-05-01', 548000, 5.2, 8.5, 64000),
  ('2026-06-01', 562000, 4.9, 8.6, 59000);

-- ---------------------------------------------------------------------
-- Productlijnen
-- ---------------------------------------------------------------------
insert into productlijnen (naam, marge_pct) values
  ('Pure Chocolade 70%',      42.5),
  ('Melkchocolade Klassiek',  38.0),
  ('Witte Chocolade',         35.2),
  ('Hazelnoot Pralines',      48.9),
  ('Seizoens Bonbons',        51.3),
  ('Cacaopoeder Bulk',        22.7),
  ('Vegan Chocoladereep',     44.1),
  ('Suikervrij Assortiment',  39.8),
  ('Luxe Geschenkdozen',      55.6),
  ('Chocolade Hagelslag',     28.4),
  ('Fairtrade Repen 85%',     46.0),
  ('Kinderchocolade Figuren', 33.5);

-- ---------------------------------------------------------------------
-- Batches (verspilling_pct = gegenereerd)
-- ---------------------------------------------------------------------
insert into batches (productielijn, datum, output_kg, afgekeurd_kg, productie_uren) values
  ('Lijn A - Pure',      '2026-05-20', 1200, 54, 8.0),
  ('Lijn A - Pure',      '2026-05-27', 1180, 41, 8.0),
  ('Lijn B - Melk',      '2026-05-21', 1550, 88, 8.5),
  ('Lijn B - Melk',      '2026-05-28', 1600, 72, 8.0),
  ('Lijn C - Wit',       '2026-05-22', 900,  63, 7.0),
  ('Lijn C - Wit',       '2026-05-29', 870,  48, 6.5),
  ('Lijn D - Pralines',  '2026-05-23', 640,  19, 5.0),
  ('Lijn D - Pralines',  '2026-05-30', 660,  25, 5.5),
  ('Lijn E - Bonbons',   '2026-05-24', 420,  31, 4.0),
  ('Lijn E - Bonbons',   '2026-05-31', 450,  22, 4.0),
  ('Lijn F - Vegan',     '2026-05-25', 780,  35, 6.0),
  ('Lijn F - Vegan',     '2026-06-01', 810,  29, 6.0);

-- ---------------------------------------------------------------------
-- Voorraad
-- ---------------------------------------------------------------------
insert into voorraad (product, huidige_voorraad, minimum_voorraad) values
  ('Cacaobonen (kg)',            8200,  5000),
  ('Cacaoboter (kg)',            3100,  2000),
  ('Melkpoeder (kg)',            2750,  3000),
  ('Suiker (kg)',                9400,  4000),
  ('Hazelnoten (kg)',            1450,  1500),
  ('Verpakking repen (stuks)',   62000, 40000),
  ('Verpakking dozen (stuks)',   18000, 25000),
  ('Vanille-extract (liter)',    320,   200),
  ('Lecithine (kg)',             540,   300),
  ('Vegan melkalternatief (kg)', 980,   800),
  ('Geschenklint (rollen)',      210,   150),
  ('Etiketten (stuks)',          75000, 50000);

-- ---------------------------------------------------------------------
-- Facturen
-- ---------------------------------------------------------------------
insert into facturen (klant, bedrag, vervaldatum, status) values
  ('Albert Heijn',          124500, '2026-06-15', 'open'),
  ('Jumbo Supermarkten',    98200,  '2026-06-10', 'open'),
  ('Lidl Nederland',        76400,  '2026-05-20', 'te laat'),
  ('Plus Retail',           45300,  '2026-06-20', 'open'),
  ('Sligro Food Group',     63800,  '2026-04-30', 'betaald'),
  ('Bidfood Groothandel',   58900,  '2026-05-15', 'te laat'),
  ('Chocolaterie De Luxe',  12400,  '2026-06-25', 'open'),
  ('Speciaalzaak Bonbon',   8700,   '2026-05-28', 'betaald'),
  ('Hema',                  34200,  '2026-06-12', 'open'),
  ('Marqt',                 21600,  '2026-05-18', 'te laat'),
  ('Ekoplaza',              19800,  '2026-06-18', 'open'),
  ('Horeca Groothandel BV', 41200,  '2026-04-22', 'betaald');

-- ---------------------------------------------------------------------
-- Campagnes (roi_pct = gegenereerd)
-- ---------------------------------------------------------------------
insert into campagnes (naam, klantsegment, budget, omzet, periode) values
  ('Valentijn 2026',         'supermarkt',   45000, 132000, 'Q1 2026'),
  ('Pasen Bonbons',          'supermarkt',   38000, 94000,  'Q2 2026'),
  ('Sinterklaas 2025',       'supermarkt',   72000, 245000, 'Q4 2025'),
  ('Kerstgeschenken 2025',   'speciaalzaak', 55000, 198000, 'Q4 2025'),
  ('Vegan Lente',            'speciaalzaak', 22000, 51000,  'Q2 2026'),
  ('Horeca Najaar',          'groothandel',  31000, 67000,  'Q4 2025'),
  ('Zomer Pralines',         'speciaalzaak', 18000, 39000,  'Q3 2025'),
  ('Fairtrade Bewustwording', 'supermarkt',  27000, 48000,  'Q1 2026'),
  ('Groothandel Bulk Deal',  'groothandel',  40000, 88000,  'Q2 2026'),
  ('Suikervrij Lancering',   'supermarkt',   33000, 41000,  'Q1 2026'),
  ('Luxe Geschenkdozen',     'speciaalzaak', 26000, 97000,  'Q4 2025'),
  ('Back to School Repen',   'groothandel',  15000, 34000,  'Q3 2025');

-- ---------------------------------------------------------------------
-- Klanten (marge_pct = gegenereerd)
-- ---------------------------------------------------------------------
insert into klanten (naam, segment, omzet, kosten, order_frequentie) values
  ('Albert Heijn',          'supermarkt',   1240000, 880000,  48),
  ('Jumbo Supermarkten',    'supermarkt',   980000,  720000,  44),
  ('Lidl Nederland',        'supermarkt',   760000,  590000,  36),
  ('Plus Retail',           'supermarkt',   453000,  330000,  30),
  ('Sligro Food Group',     'groothandel',  638000,  510000,  24),
  ('Bidfood Groothandel',   'groothandel',  589000,  470000,  22),
  ('Chocolaterie De Luxe',  'speciaalzaak', 124000,  68000,   18),
  ('Speciaalzaak Bonbon',   'speciaalzaak', 87000,   49000,   15),
  ('Hema',                  'supermarkt',   342000,  255000,  28),
  ('Marqt',                 'speciaalzaak', 216000,  140000,  20),
  ('Ekoplaza',              'speciaalzaak', 198000,  121000,  19),
  ('Horeca Groothandel BV', 'groothandel',  412000,  330000,  21);

-- ---------------------------------------------------------------------
-- Klachten
-- ---------------------------------------------------------------------
insert into klachten (klant, categorie, omschrijving, status, responstijd_uur) values
  ('Albert Heijn',         'levering',  'Levering 2 dagen te laat aangekomen',          'gesloten', 4.5),
  ('Jumbo Supermarkten',   'kwaliteit', 'Bonbons gesmolten bij ontvangst',              'gesloten', 6.0),
  ('Lidl Nederland',       'factuur',   'Factuurbedrag komt niet overeen met order',    'open',     12.0),
  ('Plus Retail',          'levering',  'Onvolledige pallet ontvangen',                 'gesloten', 3.2),
  ('Sligro Food Group',    'kwaliteit', 'Verkeerde houdbaarheidsdatum op etiket',       'open',     8.5),
  ('Chocolaterie De Luxe', 'kwaliteit', 'Witte uitslag op pure chocolade',              'gesloten', 5.0),
  ('Speciaalzaak Bonbon',  'levering',  'Verkeerd adres beleverd',                      'gesloten', 2.0),
  ('Hema',                 'factuur',   'Dubbele factuur ontvangen',                    'open',     18.0),
  ('Marqt',                'kwaliteit', 'Beschadigde verpakking geschenkdozen',         'gesloten', 7.5),
  ('Ekoplaza',             'levering',  'Bestelling niet geleverd op afgesproken dag',  'open',     10.0),
  ('Bidfood Groothandel',  'factuur',   'Onjuiste BTW berekening',                      'gesloten', 9.0),
  ('Horeca Groothandel BV','kwaliteit', 'Smaakafwijking in melkchocolade-batch',        'open',     14.0);

-- ---------------------------------------------------------------------
-- Duurzaamheid
-- ---------------------------------------------------------------------
insert into duurzaamheid (datum, co2_uitstoot, energieverbruik_kwh, retour_pct, productlijn) values
  ('2026-01-01', 142.5, 38500, 2.1, 'Pure Chocolade 70%'),
  ('2026-01-01', 168.0, 44200, 3.4, 'Melkchocolade Klassiek'),
  ('2026-02-01', 138.2, 37100, 1.9, 'Pure Chocolade 70%'),
  ('2026-02-01', 159.8, 42800, 3.1, 'Melkchocolade Klassiek'),
  ('2026-03-01', 131.0, 35600, 1.7, 'Pure Chocolade 70%'),
  ('2026-03-01', 95.4,  26300, 2.6, 'Vegan Chocoladereep'),
  ('2026-04-01', 128.7, 34900, 1.6, 'Pure Chocolade 70%'),
  ('2026-04-01', 88.9,  24100, 2.3, 'Vegan Chocoladereep'),
  ('2026-05-01', 124.3, 33700, 1.5, 'Pure Chocolade 70%'),
  ('2026-05-01', 151.2, 40500, 2.9, 'Melkchocolade Klassiek'),
  ('2026-05-01', 84.1,  22800, 2.0, 'Vegan Chocoladereep'),
  ('2026-06-01', 119.6, 32400, 1.4, 'Pure Chocolade 70%');

-- ---------------------------------------------------------------------
-- Auditlog
-- ---------------------------------------------------------------------
insert into auditlog (tijdstip, gebruiker, actie) values
  ('2026-06-01 08:12:00+02', 'sophie.bakker', 'Inloggen dashboard'),
  ('2026-06-01 08:15:00+02', 'sophie.bakker', 'KPI-overzicht bekeken'),
  ('2026-06-01 09:05:00+02', 'mark.devries',  'Financieel rapport geëxporteerd'),
  ('2026-06-01 09:48:00+02', 'lotte.jansen',  'Productiebatches bekeken'),
  ('2026-06-01 10:22:00+02', 'daan.smit',     'Campagne ROI geanalyseerd'),
  ('2026-06-02 07:00:00+02', 'ruben.bos',     'Gebruiker julia.peters gedeactiveerd'),
  ('2026-06-02 08:30:00+02', 'emma.visser',   'Klacht #3 geopend'),
  ('2026-06-02 08:55:00+02', 'tom.meijer',    'Klacht #7 gesloten'),
  ('2026-06-02 09:15:00+02', 'noor.dekker',   'Duurzaamheidsrapport bekeken'),
  ('2026-06-02 09:40:00+02', 'ruben.bos',     'Auditlog geraadpleegd'),
  ('2026-06-02 10:05:00+02', 'mark.devries',  'Factuur Lidl gemarkeerd als te laat'),
  ('2026-06-02 10:30:00+02', 'sophie.bakker', 'Uitloggen dashboard');
