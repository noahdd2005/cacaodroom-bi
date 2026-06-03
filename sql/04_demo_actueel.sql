-- =====================================================================
-- De Cacaodroom — BI Dashboard
-- 04_demo_actueel.sql  |  Verse demo-data tot en met 1 juni 2026
--
-- Doel: de tijd-gevoelige tabellen voor de drie laatste dashboards
-- (klachten, duurzaamheid) vullen met RECENTE data, zodat:
--   * "Klachten deze week" en de lijngrafiek "klachten per week (laatste
--     8 weken)" gevuld zijn (venster ~13 apr 2026 t/m 1 jun 2026);
--   * de duurzaamheidsgrafieken (CO2 per batch, energie per maand) een
--     mooie reeks jan–jun 2026 tonen rond de target van 60 kg CO2.
--
-- Run dit in de Supabase SQL Editor NA 01_schema.sql en 02_seed.sql.
-- LET OP: dit verwijdert eerst de bestaande klachten- en duurzaamheid-
-- rijen en zet er nieuwe voor in de plaats. De andere tabellen blijven
-- ongemoeid (alleen laatste_login en auditlog worden bijgewerkt/aangevuld).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) KLACHTEN  — verspreid over de laatste 8 weken (t/m 1 juni 2026)
--    created_at wordt expliciet gezet (anders pakt de DB now()).
-- ---------------------------------------------------------------------
delete from klachten;

insert into klachten (klant, categorie, omschrijving, status, responstijd_uur, created_at) values
  -- week van 13 apr 2026
  ('Albert Heijn',          'levering',  'Levering 1 dag te laat aangekomen',            'gesloten', 4.5,  '2026-04-14 09:20:00+02'),
  ('Speciaalzaak Bonbon',   'kwaliteit', 'Bonbons licht beschadigd in transport',        'gesloten', 6.0,  '2026-04-16 14:05:00+02'),
  -- week van 20 apr 2026
  ('Jumbo Supermarkten',    'factuur',   'Factuurbedrag wijkt af van bestelling',        'gesloten', 7.0,  '2026-04-22 10:40:00+02'),
  -- week van 27 apr 2026
  ('Lidl Nederland',        'levering',  'Onvolledige pallet ontvangen',                 'gesloten', 3.2,  '2026-04-28 08:15:00+02'),
  ('Hema',                  'kwaliteit', 'Verkeerde houdbaarheidsdatum op etiket',       'gesloten', 5.5,  '2026-04-30 16:30:00+02'),
  -- week van 4 mei 2026
  ('Plus Retail',           'levering',  'Bestelling op verkeerd adres geleverd',        'gesloten', 2.0,  '2026-05-06 11:10:00+02'),
  -- week van 11 mei 2026
  ('Sligro Food Group',     'kwaliteit', 'Witte uitslag op pure chocolade',              'gesloten', 8.5,  '2026-05-12 09:50:00+02'),
  ('Ekoplaza',              'factuur',   'Dubbele factuur ontvangen',                    'gesloten', 6.5,  '2026-05-14 13:25:00+02'),
  -- week van 18 mei 2026
  ('Marqt',                 'kwaliteit', 'Beschadigde verpakking geschenkdozen',         'gesloten', 7.5,  '2026-05-19 10:00:00+02'),
  -- week van 25 mei 2026
  ('Bidfood Groothandel',   'factuur',   'Onjuiste BTW-berekening',                      'gesloten', 9.0,  '2026-05-26 15:40:00+02'),
  ('Chocolaterie De Luxe',  'levering',  'Levering 2 dagen vertraagd',                   'open',     12.0, '2026-05-28 08:30:00+02'),
  -- week van 1 jun 2026 ("deze week")
  ('Horeca Groothandel BV', 'kwaliteit', 'Smaakafwijking in melkchocolade-batch',        'open',     5.0,  '2026-06-01 09:05:00+02'),
  ('Albert Heijn',          'levering',  'Te weinig dozen geleverd t.o.v. order',        'open',     3.5,  '2026-06-01 14:20:00+02'),
  ('Jumbo Supermarkten',    'factuur',   'Korting niet verwerkt op factuur',             'open',     6.0,  '2026-06-02 11:45:00+02');

-- ---------------------------------------------------------------------
-- 2) DUURZAAMHEID  — maandreeks jan–jun 2026, CO2 rond target 60 kg
--    energie daalt licht over de maanden; retour% per productlijn.
-- ---------------------------------------------------------------------
delete from duurzaamheid;

insert into duurzaamheid (datum, co2_uitstoot, energieverbruik_kwh, retour_pct, productlijn) values
  ('2026-01-01', 72.4, 38500, 2.1, 'Pure Chocolade 70%'),
  ('2026-01-01', 78.0, 44200, 3.4, 'Melkchocolade Klassiek'),
  ('2026-01-01', 51.2, 26300, 2.6, 'Vegan Chocoladereep'),
  ('2026-02-01', 69.8, 37100, 1.9, 'Pure Chocolade 70%'),
  ('2026-02-01', 74.5, 42800, 3.1, 'Melkchocolade Klassiek'),
  ('2026-03-01', 64.1, 35600, 1.7, 'Pure Chocolade 70%'),
  ('2026-03-01', 48.9, 24100, 2.3, 'Vegan Chocoladereep'),
  ('2026-04-01', 61.3, 34900, 1.6, 'Pure Chocolade 70%'),
  ('2026-04-01', 70.2, 40500, 2.9, 'Melkchocolade Klassiek'),
  ('2026-05-01', 58.7, 33700, 1.5, 'Pure Chocolade 70%'),
  ('2026-05-01', 46.4, 22800, 2.0, 'Vegan Chocoladereep'),
  ('2026-06-01', 55.6, 32400, 1.4, 'Pure Chocolade 70%'),
  ('2026-06-01', 66.9, 39100, 2.7, 'Melkchocolade Klassiek');

-- ---------------------------------------------------------------------
-- 2b) KPI-SNAPSHOTS  — 12-maandsreeks t/m 1 juni 2026 (CEO-dashboard)
--     Zorgt dat de omzet-lijngrafiek netjes tot juni 2026 loopt.
--     De function /api/kpis pakt de laatste 14 snapshots op datum.
-- ---------------------------------------------------------------------
delete from kpi_snapshots;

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
-- 3) GEBRUIKERS  — laatste_login naar recente data (eind mei / begin jun 2026)
--    (alleen voor de actieve accounts; geblokkeerde laten we in 't verleden)
-- ---------------------------------------------------------------------
update gebruikers set laatste_login = '2026-06-02 08:12:00+02' where gebruikersnaam = 'thijs';
update gebruikers set laatste_login = '2026-06-02 09:05:00+02' where gebruikersnaam = 'noah';
update gebruikers set laatste_login = '2026-06-01 07:48:00+02' where gebruikersnaam = 'dien';
update gebruikers set laatste_login = '2026-06-01 10:22:00+02' where gebruikersnaam = 'samir';
update gebruikers set laatste_login = '2026-06-02 08:30:00+02' where gebruikersnaam = 'zakaria';
update gebruikers set laatste_login = '2026-06-01 11:00:00+02' where gebruikersnaam = 'ouail';
update gebruikers set laatste_login = '2026-06-02 07:00:00+02' where gebruikersnaam = 'noah123';
update gebruikers set laatste_login = '2026-05-29 16:40:00+02' where gebruikersnaam = 'liam.hendriks';
update gebruikers set laatste_login = '2026-05-28 13:10:00+02' where gebruikersnaam = 'sara.willems';

-- ---------------------------------------------------------------------
-- 4) AUDITLOG  — een paar recente entries toevoegen (t/m 2 jun 2026)
-- ---------------------------------------------------------------------
insert into auditlog (tijdstip, gebruiker, actie) values
  ('2026-05-28 08:30:00+02', 'zakaria',  'Klacht Chocolaterie De Luxe geregistreerd'),
  ('2026-06-01 09:05:00+02', 'zakaria',  'Klacht Horeca Groothandel BV geregistreerd'),
  ('2026-06-01 12:00:00+02', 'ouail',    'Duurzaamheidsmeting Pure Chocolade 70% toegevoegd'),
  ('2026-06-02 07:05:00+02', 'noah123',  'Auditlog geraadpleegd'),
  ('2026-06-02 11:45:00+02', 'zakaria',  'Klacht Jumbo Supermarkten geregistreerd');

-- =====================================================================
-- Controle (optioneel):
--   select date_trunc('week', created_at) as week, count(*)
--   from klachten group by 1 order by 1;
--   select datum, productlijn, co2_uitstoot from duurzaamheid order by datum;
-- =====================================================================
