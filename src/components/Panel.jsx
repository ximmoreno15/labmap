import { useEffect, useRef, useState } from 'react';
import { BENCH_INFO, HV, HZ, benchWords } from '../lab/layout.js';
import { KIND } from '../lab/scene.js';

const drive = id => `https://drive.google.com/file/d/${encodeURIComponent(id)}/view`;
const thumb = (id, w = 800) => `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${w}`;
const sortR = a => a.slice().sort((x, y) => HZ.indexOf(x.h) - HZ.indexOf(y.h) || x.p.localeCompare(y.p));
const LABEL = { Hazardous: 'Hazardous', Caution: 'Caution', Low: 'Low risk' };

function Img({ id, w, alt, className, fallback }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [id]);
  if (!id || failed) return fallback || null;
  return <img className={className} src={thumb(id, w)} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} />;
}

const WIKI = [
  [/falcon/, ['Centrifuge tube']], [/eppendorf|microtube/, ['Microcentrifuge tube', 'Eppendorf tube', 'Centrifuge tube']], [/cryo/, ['Cryovial', 'Vial']], [/vial/, ['Vial']],
  [/parafilm/, ['Parafilm']], [/serological/, ['Serological pipette', 'Graduated pipette']], [/micropipette/, ['Micropipette', 'Pipette']], [/tip/, ['Pipette tip', 'Pipette']],
  [/kimwipe/, ['Kimwipes', 'Kimtech']], [/autoclave/, ['Autoclave tape', 'Autoclave']], [/glass/, ['Laboratory glassware', 'Beaker (laboratory equipment)']],
  [/pipettor/, ['Pipette controller', 'Pipette']], [/stericup/, ['Vacuum filtration', 'Filtration']], [/petri/, ['Petri dish']],
];
const wikiCache = {};
async function wikiPhoto(label) {
  const t = label.toLowerCase(), hit = WIKI.find(([re]) => re.test(t)); if (!hit) return null;
  if (t in wikiCache) return wikiCache[t];
  for (const title of hit[1]) {
    try {
      const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`);
      if (!r.ok) continue; const d = await r.json(); const src = d.originalimage?.source || d.thumbnail?.source;
      if (src) return (wikiCache[t] = { src: d.thumbnail?.source || src, title: d.title, url: d.content_urls?.desktop?.page, text: d.extract });
    } catch { /* offline or blocked: show the 3D view only */ }
  }
  return (wikiCache[t] = null);
}
function DrawerView({ d, onBench, goHome }) {
  const [w, setW] = useState(undefined);
  useEffect(() => { let on = true; setW(undefined); wikiPhoto(d.label).then(x => on && setW(x)); return () => { on = false; }; }, [d.label]);
  return <>
    <button className="back" onClick={goHome}>← Home</button>
    {w?.src && <div className="hero"><img className="hero-img" src={w.src} alt={`Reference photo: ${w.title}`} referrerPolicy="no-referrer" /></div>}
    <div className="kicker">Drawer · Bench {d.bench}</div>
    <h2>{d.label}</h2>
    <p className="muted">The drawer is open on the map. {w?.src ? 'Reference photo from Wikipedia; the brand in the lab may look different.' : ''}</p>
    {w?.text && <section><h3>What it is</h3><p>{w.text.split('. ').slice(0, 2).join('. ').replace(/\.?$/, '.')}</p>{w.url && <a className="hero-open" style={{ position: 'static' }} href={w.url} target="_blank" rel="noopener noreferrer">Wikipedia: {w.title} ↗</a>}</section>}
    <div style={{ marginTop: 14 }}><button className="btn" onClick={onBench}>Bench {d.bench}</button></div>
  </>;
}

function Badge({ h }) {
  return <span className={`badge b-${h}`}><i style={{ background: HV[h] }} />{LABEL[h] || h}</span>;
}

function Bar({ rs }) {
  const n = rs.length || 1, c = { Hazardous: 0, Caution: 0, Low: 0 };
  rs.forEach(r => c[r.h]++);
  return <div className="bar">{HZ.map(h => <i key={h} style={{ width: `${(c[h] / n) * 100}%`, background: HV[h] }} />)}</div>;
}

function Row({ r, sub, onOpen }) {
  return (
    <button className="row" onClick={onOpen}>
      <span className="thumb">
        <Img id={r.fid} w={160} alt="" fallback={<span className="thumb-ph" style={{ background: HV[r.h] }} />} />
      </span>
      <span className="row-txt">
        <span className="row-name">{r.p}</span>
        <span className="row-sub">{sub}</span>
      </span>
      <span className="row-end">{r.al ? <span className="flag">Check</span> : <i className="dot" style={{ background: HV[r.h] }} />}</span>
    </button>
  );
}

function Detail({ r, locName, onBack, onShow, onLoc }) {
  const facts = [
    ['Amount', r.amt], ['Brand', r.br], ['Container', r.c ? (r.c.body === 'amber' ? 'amber ' : '') + KIND[r.c.type] : ''],
    ['Catalog', r.cat, 1], ['Lot', r.lot, 1], ['CAS', r.cas, 1],
  ].filter(x => x[1]);
  const ppe = (r.ppe || '').split(/[,;]+/).map(s => s.trim()).filter(Boolean);
  return (
    <div className="detail">
      <button className="back" onClick={onBack}>← Back</button>
      <div className="hero">
        <Img id={r.fid} w={1000} alt={`Label of ${r.p}`} className="hero-img" fallback={<div className="hero-ph">No photo yet</div>} />
        {r.fid && <a className="hero-open" href={drive(r.fid)} target="_blank" rel="noopener noreferrer">Full photo ↗</a>}
      </div>
      <Badge h={r.h} />
      <h2 className="d-name">{r.p}</h2>
      {r.cn && r.cn !== r.p && <div className="d-cn">{r.cn}</div>}
      <div className="d-actions">
        <button className="btn primary" onClick={onShow}>Show on map</button>
        {locName && <button className="btn" onClick={onLoc}>{locName}</button>}
      </div>
      {r.n && <div className={`note${r.al ? ' al' : ''}`}>{r.n}</div>}
      {r.w && <section><h3>What it is</h3><p>{r.w}</p></section>}
      {r.hd && <section><h3>How to handle</h3><p>{r.hd}</p></section>}
      {ppe.length > 0 && <section><h3>Protection</h3><div className="tags">{ppe.map(p => <span key={p}>{p}</span>)}</div></section>}
      {r.st && <section><h3>Storage</h3><p>{r.st}</p></section>}
      {facts.length > 0 && <section><h3>Label info</h3><dl className="facts">{facts.map(([a, b, m]) => <div key={a}><dt>{a}</dt><dd className={m ? 'mono' : ''}>{b}</dd></div>)}</dl></section>}
    </div>
  );
}

export default function Panel({ inv, error, view, setView, units, openId, setOpenId, select, goHome }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.scrollTop = 0; }, [openId, view.sel, view.q, view.hz, view.onlyAlerts]);

  if (error) return <div className="sheet-body" ref={ref}><div className="empty">The inventory did not load ({error}). Reload the page to try again.</div></div>;
  if (!inv) return <div className="sheet-body" ref={ref}><div className="empty">Loading the lab…</div></div>;

  const { records, locs, supplies } = inv;
  const passes = r => (view.hz === 'all' || r.h === view.hz) && (!view.onlyAlerts || r.al) && (!view.q || r.s.includes(view.q));
  const unitOf = key => units.find(u => u.key === key);
  const unitForLoc = loc => units.find(u => u.chem === loc);
  const recsOf = u => (u?.chem ? records.filter(r => r.loc === u.chem) : []);
  const nameOf = u => (u?.chem && locs[u.chem]?.name) || u?.name;
  const openLoc = key => { const u = unitForLoc(key); select(u ? u.key : `loc:${key}`); };
  const openRec = r => { const u = unitForLoc(r.loc); if (u) select(u.key, r.id); else { setView(v => ({ ...v, sel: `loc:${r.loc}` })); setOpenId(r.id); } };
  const row = (r, withLoc) => <Row key={r.id} r={r} sub={[withLoc && locs[r.loc]?.name, r.amt, r.br].filter(Boolean).join(' · ') || LABEL[r.h]} onOpen={() => openRec(r)} />;
  const filtering = view.q || view.hz !== 'all' || view.onlyAlerts;
  const equip = units.filter(u => u.equip).sort((a, b) => (a.code || 'zz').localeCompare(b.code || 'zz') || a.name.localeCompare(b.name));
  const eqRow = e => <button key={e.key} className="row slim" onClick={() => select(e.key)}><span className="ico">⌂</span><span className="row-txt"><span className="row-name">{e.name}</span><span className="row-sub">{[e.code, e.where].filter(Boolean).join(' · ')}</span></span></button>;
  const eqSel = view.sel && units.find(u => u.equip && u.key === view.sel);
  const drSel = view.sel && units.find(u => u.drawer && u.key === view.sel);
  const rec = openId != null && records.find(r => r.id === openId);
  let body;

  if (rec) {
    const u = unitForLoc(rec.loc);
    body = <Detail r={rec} locName={locs[rec.loc]?.name} onBack={() => setOpenId(null)} onShow={() => u && select(u.key, rec.id)} onLoc={() => { setOpenId(null); openLoc(rec.loc); }} />;
  } else if (drSel) {
    body = <DrawerView d={drSel} goHome={goHome} onBench={() => select('S' + drSel.bench)} />;
  } else if (eqSel) {
    body = (
      <>
        <button className="back" onClick={goHome}>← Home</button>
        <div className="kicker">Equipment{eqSel.code && ` · ${eqSel.code}`}</div>
        <h2>{eqSel.name}</h2>
        <p className="muted">{eqSel.where}. No chemicals are stored here.</p>
      </>
    );
  } else if (view.sel) {
    const lk = view.sel.startsWith('loc:') ? view.sel.slice(4) : null;
    const u = lk ? { key: view.sel, chem: lk, name: locs[lk]?.name || lk } : unitOf(view.sel);
    const all = recsOf(u), rs = sortR(all.filter(passes)), loc = u?.chem && locs[u.chem], sup = u?.letter && supplies[u.letter];
    const count = k => all.filter(r => r.h === k).length;
    body = (
      <>
        <button className="back" onClick={goHome}>← Home</button>
        {loc?.photo && <div className="cover"><Img id={loc.photo} w={900} alt={`Photo of ${nameOf(u)}`} className="hero-img" /></div>}
        <div className="kicker">Location</div>
        <h2>{nameOf(u)}</h2>
        <p className="muted">{loc?.where || u?.where}{lk && ' · not in the 3D model yet'}</p>
        {all.length > 0 && <>
          <div className="stats">
            <div><b>{all.length}</b><small>chemicals</small></div>
            <div><b className="t-haz">{count('Hazardous')}</b><small>hazardous</small></div>
            <div><b>{all.filter(r => r.al).length}</b><small>to check</small></div>
          </div>
          <Bar rs={all} />
        </>}
        {u?.letter && BENCH_INFO[u.letter] && (() => { const b = BENCH_INFO[u.letter]; return <>
          {b.shelf && <section><h3>Shelf label</h3><p>{b.shelf}</p></section>}
          {b.equipment?.length > 0 && <section><h3>On the counter</h3><div className="tags">{b.equipment.map(x => <span key={x}>{x}</span>)}</div></section>}
          {b.drawers?.length > 0 && <section><h3>Drawers</h3><div className="tags">{b.drawers.map((x, j) => j < 2 ? <button key={x} className="tag-btn" onClick={() => select(`dr:${u.letter}:${j}`)}>{x} ›</button> : <span key={x}>{x}</span>)}</div></section>}
          {b.below?.length > 0 && <section><h3>Under the counter</h3><div className="tags">{b.below.map(x => <span key={x}>{x}</span>)}</div></section>}
        </>; })()}
        {sup && <section><h3>Supplies here</h3><div className="tags">{sup.map(s => <span key={s}>{s}</span>)}</div></section>}
        {(view.sel === 'SF' || view.sel === 'SG' || view.sel === 'SH') && <p className="muted">More chemicals in the yellow cabinet under this counter.</p>}
        {all.length > 0 && <section>
          <h3>{rs.length === all.length ? 'Chemicals' : `${rs.length} of ${all.length} match`}</h3>
          {rs.length ? rs.map(r => row(r)) : <div className="empty">Nothing matches the filters.</div>}
        </section>}
        {!all.length && !sup && <div className="empty">No chemicals recorded here yet.</div>}
      </>
    );
  } else if (filtering) {
    const rs = sortR(records.filter(passes));
    const words = u => [...new Set([...(supplies[u.letter] || []), ...benchWords(u.letter)])];
    const supHits = view.q ? units.filter(u => u.letter && words(u).some(s => s.toLowerCase().includes(view.q))) : [];
    const eqHits = view.q ? equip.filter(e => `${e.name} ${e.code}`.toLowerCase().includes(view.q)) : [];
    body = (
      <>
        <div className="kicker">{[view.q && `“${view.q}”`, view.hz !== 'all' && LABEL[view.hz], view.onlyAlerts && 'to check'].filter(Boolean).join(' · ')}</div>
        <h2>{rs.length + supHits.length + eqHits.length} result{rs.length + supHits.length + eqHits.length === 1 ? '' : 's'}</h2>
        {eqHits.length > 0 && <section><h3>Equipment</h3>{eqHits.map(eqRow)}</section>}
        {supHits.length > 0 && <section><h3>Supplies & equipment at benches</h3>{supHits.map(u => <button key={u.key} className="row slim" onClick={() => select(u.key)}><span className="ico">▦</span><span className="row-txt"><span className="row-name">{words(u).filter(s => s.toLowerCase().includes(view.q)).join(', ')}</span><span className="row-sub">{u.name}</span></span></button>)}</section>}
        {rs.length ? <section><h3>Chemicals</h3>{rs.map(r => row(r, true))}</section> : <div className="empty">No chemicals match. Try a shorter word, a brand or a CAS number.</div>}
      </>
    );
  } else {
    const al = records.filter(r => r.al);
    const counts = {}; records.forEach(r => { counts[r.loc] = (counts[r.loc] || 0) + 1; });
    const byLoc = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    body = (
      <>
        <div className="kicker">Room 0458.1</div>
        <h2>Find any chemical</h2>
        <p className="muted">Search above, or tap a cabinet, bench or bottle on the map.</p>
        <div className="stats">
          <div><b>{records.length}</b><small>chemicals</small></div>
          <div><b className="t-haz">{records.filter(r => r.h === 'Hazardous').length}</b><small>hazardous</small></div>
          <div><b>{al.length}</b><small>to check</small></div>
        </div>
        <section>
          <h3>Places</h3>
          <div className="places">
            {byLoc.map(k => { const rs = records.filter(r => r.loc === k); return (
              <button key={k} className="place" onClick={() => openLoc(k)}>
                <span className="place-img"><Img id={locs[k]?.photo} w={400} alt="" fallback={<span className="place-ph" />} /></span>
                <span className="place-name">{locs[k]?.name || k}</span>
                <span className="place-n">{rs.length} chemicals</span>
                <Bar rs={rs} />
              </button>
            ); })}
          </div>
        </section>
        {al.length > 0 && <section>
          <h3>Needs attention</h3>
          {sortR(al).slice(0, 8).map(r => row(r, true))}
          {al.length > 8 && <button className="btn wide" onClick={() => setView(v => ({ ...v, onlyAlerts: true }))}>See all {al.length}</button>}
        </section>}
        <section><h3>Equipment</h3>{equip.map(eqRow)}</section>
      </>
    );
  }
  return <div className="sheet-body" ref={ref}>{body}</div>;
}
