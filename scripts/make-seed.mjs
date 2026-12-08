// Builds supabase/seed.sql from public/data.json and the default locations.
import { readFileSync, writeFileSync } from 'node:fs';
import { LOCATIONS, SUPPLIES } from '../src/lab/layout.js';

const q = v => (v === null || v === undefined || v === '' ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const rows = JSON.parse(readFileSync(new URL('../public/data.json', import.meta.url)));
const keyByName = Object.fromEntries(LOCATIONS.map(l => [l.name, l.key]));
let sql = '-- Seed data for the lab chemical map\n\n';
sql += 'insert into public.locations (key, name, description, photo_file_id, sort_order) values\n' +
  LOCATIONS.map((l, i) => `(${q(l.key)}, ${q(l.name)}, ${q(l.where)}, ${q(l.photo)}, ${i})`).join(',\n') +
  '\non conflict (key) do update set name = excluded.name, description = excluded.description, photo_file_id = excluded.photo_file_id, sort_order = excluded.sort_order;\n\n';
sql += 'insert into public.supplies (bench, item) values\n' +
  Object.entries(SUPPLIES).flatMap(([b, items]) => items.map(it => `(${q(b)}, ${q(it)})`)).join(',\n') + ';\n\n';
sql += 'insert into public.chemicals (location_key, product, chemical_name, hazard_level, what_it_is, how_to_handle, ppe, storage, amount, brand, catalog, lot, cas, notes, photo_file_id, reviewed) values\n' +
  rows.map(r => `(${[keyByName[r.loc], r.p, r.cn, r.h, r.w, r.hd, r.ppe, r.st, r.amt, r.br, r.cat, r.lot, r.cas, r.n, r.fid].map(q).join(', ')}, ${r.rev ? 'true' : 'false'})`).join(',\n') + ';\n';
writeFileSync(new URL('../supabase/seed.sql', import.meta.url), sql);
console.log(`seed.sql written: ${LOCATIONS.length} locations, ${rows.length} chemicals`);
