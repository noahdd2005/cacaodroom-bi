-- =====================================================================
-- De Cacaodroom — BI Dashboard
-- 03_migratie_productie_uren.sql
-- Voegt de kolom `productie_uren` toe aan een BESTAANDE batches-tabel en
-- vult de bestaande rijen met realistische waarden (voor US-07: productie/uur).
--
-- Run dit in de Supabase SQL Editor als je 01/02 al eerder hebt gedraaid.
-- (Heb je de schema's nog niet gedraaid? Dan staat de kolom al in 01_schema.sql
--  en de waarden in 02_seed.sql — deze migratie is dan niet nodig.)
-- =====================================================================

-- 1) Kolom toevoegen (idempotent).
alter table batches
  add column if not exists productie_uren numeric;

-- 2) Bestaande rijen vullen op basis van productielijn (alleen waar nog leeg).
update batches set productie_uren = 8.0 where productie_uren is null and productielijn = 'Lijn A - Pure'     and datum = '2026-05-20';
update batches set productie_uren = 8.0 where productie_uren is null and productielijn = 'Lijn A - Pure'     and datum = '2026-05-27';
update batches set productie_uren = 8.5 where productie_uren is null and productielijn = 'Lijn B - Melk'     and datum = '2026-05-21';
update batches set productie_uren = 8.0 where productie_uren is null and productielijn = 'Lijn B - Melk'     and datum = '2026-05-28';
update batches set productie_uren = 7.0 where productie_uren is null and productielijn = 'Lijn C - Wit'      and datum = '2026-05-22';
update batches set productie_uren = 6.5 where productie_uren is null and productielijn = 'Lijn C - Wit'      and datum = '2026-05-29';
update batches set productie_uren = 5.0 where productie_uren is null and productielijn = 'Lijn D - Pralines' and datum = '2026-05-23';
update batches set productie_uren = 5.5 where productie_uren is null and productielijn = 'Lijn D - Pralines' and datum = '2026-05-30';
update batches set productie_uren = 4.0 where productie_uren is null and productielijn = 'Lijn E - Bonbons'  and datum = '2026-05-24';
update batches set productie_uren = 4.0 where productie_uren is null and productielijn = 'Lijn E - Bonbons'  and datum = '2026-05-31';
update batches set productie_uren = 6.0 where productie_uren is null and productielijn = 'Lijn F - Vegan'    and datum = '2026-05-25';
update batches set productie_uren = 6.0 where productie_uren is null and productielijn = 'Lijn F - Vegan'    and datum = '2026-06-01';

-- 3) Vangnet: eventuele overige NULL-rijen een redelijke standaard geven
--    (8 uur), zodat output_kg / productie_uren nooit door NULL deelt.
update batches set productie_uren = 8.0 where productie_uren is null;

-- Controle:
-- select productielijn, datum, output_kg, productie_uren,
--        round(output_kg / productie_uren, 1) as kg_per_uur
-- from batches order by datum;
