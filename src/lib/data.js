import { supabase } from './supabase.js';
import { ALERT, LOCATIONS, SUPPLIES } from '../lab/layout.js';

const finish = r => ({ ...r, al: ALERT.test(r.n || '') && !r.rev, s: [r.p, r.cn, r.cas, r.br, r.cat, r.w].join(' ').toLowerCase() });

function defaults() {
  const locs = Object.fromEntries(LOCATIONS.map(l => [l.key, { name: l.name, where: l.where, photo: l.photo }]));
  return { locs, supplies: SUPPLIES };
}

async function fromSupabase() {
  const [l, c, s] = await Promise.all([
    supabase.from('locations').select('key,name,description,photo_file_id').order('sort_order'),
    supabase.from('chemicals').select('*').order('id').range(0, 4999),
    supabase.from('supplies').select('bench,item').order('id'),
  ]);
  const err = l.error || c.error || s.error;
  if (err) throw err;
  if (!c.data.length) throw new Error('Supabase tables are empty');
  const locs = Object.fromEntries(l.data.map(x => [x.key, { name: x.name, where: x.description || '', photo: x.photo_file_id }]));
  const supplies = {};
  s.data.forEach(x => (supplies[x.bench] = supplies[x.bench] || []).push(x.item));
  const records = c.data.map(x => finish({
    id: x.id, loc: x.location_key, p: x.product, h: x.hazard_level, w: x.what_it_is || '', hd: x.how_to_handle || '', ppe: x.ppe || '',
    st: x.storage || '', amt: x.amount || '', br: x.brand || '', cat: x.catalog || '', lot: x.lot || '', cas: x.cas || '',
    cn: x.chemical_name || '', n: x.notes || '', fid: x.photo_file_id || '', rev: !!x.reviewed,
  }));
  return { records, locs, supplies, source: 'supabase' };
}

async function fromFile() {
  const rows = await (await fetch(`${import.meta.env.BASE_URL}data.json`)).json();
  const keyByName = Object.fromEntries(LOCATIONS.map(l => [l.name, l.key]));
  const records = rows.map((r, i) => finish({ ...r, id: i + 1, loc: keyByName[r.loc] || r.loc }));
  return { records, ...defaults(), source: 'file' };
}

export async function loadInventory() {
  if (supabase) {
    try { return await Promise.race([fromSupabase(), new Promise((_, no) => setTimeout(() => no(new Error('Supabase timed out')), 6000))]); } catch (e) { console.error('Supabase failed, using the bundled inventory', e); }
  }
  return fromFile();
}
