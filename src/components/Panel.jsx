import { Fragment, useEffect, useRef, useState } from 'react';
import { HV, HZ } from '../lab/layout.js';
import { KIND } from '../lab/scene.js';

const drive = id => `https://drive.google.com/file/d/${encodeURIComponent(id)}/view`;
const thumb = id => `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w800`;

function Photo({ id, alt, wide }) {
  const [failed, setFailed] = useState(false);
  if (!id) return null;
  if (failed) return <a className="photo-link" href={drive(id)} target="_blank" rel="noopener noreferrer">Open photo in Drive</a>;
  return (
    <a className={`photo${wide ? ' wide' : ''}`} href={drive(id)} target="_blank" rel="noopener noreferrer" title="Open the full photo">
      <img src={thumb(id)} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
    </a>
  );
}

const sortR = a => a.slice().sort((x, y) => HZ.indexOf(x.h) - HZ.indexOf(y.h) || x.p.localeCompare(y.p));

function Bar({ rs }) {
  const n = rs.length || 1, c = { Hazardous: 0, Caution: 0, Low: 0 };
  rs.forEach(r => c[r.h]++);
  return <div className="bar">{HZ.map(h => <i key={h} style={{ width: `${(c[h] / n) * 100}%`, background: HV[h] }} />)}</div>;
}

function Item({ r, locName, open, onToggle, onShow }) {
  const rows = [
    ['What it is', r.w], ['Handling', r.hd], ['Protection', r.ppe], ['Storage', r.st], ['Label name', r.cn], ['Amount', r.amt],
    ['Container', r.c ? (r.c.body === 'amber' ? 'amber ' : '') + KIND[r.c.type] : ''], ['Brand', r.br], ['Catalog #', r.cat], ['Lot #', r.lot], ['CAS #', r.cas],
  ].filter(x => x[1]);
  return (
    <div className={`item${open ? ' open hl' : ''}`} id={`it${r.id}`}>
      <button aria-expanded={open} onClick={onToggle}>
        <i className="dot" style={{ background: HV[r.h] }} />
        <span><span className="nm">{r.p}</span><br /><span className="meta">{[locName, r.amt, r.br].filter(Boolean).join(' · ')}</span></span>
        {r.al && <span className="flag">Check</span>}
      </button>
      {open && (
        <div className="det">
          <dl>
            {rows.map(([a, b]) => <Fragment key={a}><dt>{a}</dt><dd>{b}</dd></Fragment>)}
            {r.n && <div className={`nt${r.al ? ' al' : ''}`}>{r.n}</div>}
          </dl>
          <Photo id={r.fid} alt={`Label of ${r.p}`} />
          {onShow && <p><a href="#" onClick={e => { e.preventDefault(); onShow(); }}>Show it in the model</a></p>}
        </div>
      )}
    </div>
  );
}

export default function Panel({ inv, error, view, setView, units, openId, setOpenId, select, goHome }) {
  const ref = useRef(null);
  useEffect(() => {
    if (openId != null) document.getElementById(`it${openId}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    else if (ref.current) ref.current.scrollTop = 0;
  }, [openId, view.sel]);

  if (error) return <aside className="panel"><div className="empty">The inventory did not load ({error}). Reload the page to try again.</div></aside>;
  if (!inv) return <aside className="panel"><div className="empty">Loading…</div></aside>;

  const { records, locs, supplies } = inv;
  const passes = r => (view.hz === 'all' || r.h === view.hz) && (!view.onlyAlerts || r.al) && (!view.q || r.s.includes(view.q));
  const unitOf = key => units.find(u => u.key === key);
  const unitForLoc = loc => units.find(u => u.chem === loc);
  const recsOf = u => (u?.chem ? records.filter(r => r.loc === u.chem) : []);
  const nameOf = u => (u?.chem && locs[u.chem]?.name) || u?.name;
  const toggle = id => setOpenId(openId === id ? null : id);
  const item = (r, withLoc) => { const u = unitForLoc(r.loc); return <Item key={r.id} r={r} locName={withLoc ? locs[r.loc]?.name : ''} open={openId === r.id} onToggle={() => toggle(r.id)} onShow={u ? () => select(u.key, r.id) : null} />; };
  const openLoc = key => { const u = unitForLoc(key); select(u ? u.key : `loc:${key}`); };
  const filtering = view.q || view.hz !== 'all' || view.onlyAlerts;
  let body;

  const equip = units.filter(u => u.equip).sort((a, b) => (a.code || 'zz').localeCompare(b.code || 'zz') || a.name.localeCompare(b.name));
  const eqRow = e => <div key={e.key} className="lrow" onClick={() => select(e.key)}><span>{e.name}</span><em>{e.code || e.where}</em></div>;
  const eqSel = view.sel && units.find(u => u.equip && u.key === view.sel);

  if (eqSel) {
    body = (
      <>
        <button className="back" onClick={goHome}>← All locations</button>
        <h2>{eqSel.name}</h2>
        <div className="where">{[eqSel.code && `Asset ${eqSel.code}`, eqSel.where].filter(Boolean).join(' · ')}</div>
        <div className="empty">Equipment. No chemicals are stored here.</div>
      </>
    );
  } else if (view.sel) {
    const lk = view.sel.startsWith('loc:') ? view.sel.slice(4) : null;
    const u = lk ? { key: view.sel, chem: lk, name: locs[lk]?.name || lk } : unitOf(view.sel);
    const all = recsOf(u), rs = sortR(all.filter(passes)), loc = u?.chem && locs[u.chem], sup = u?.letter && supplies[u.letter];
    const count = k => all.filter(r => r.h === k).length;
    body = (
      <>
        <button className="back" onClick={goHome}>← All locations</button>
        <h2>{nameOf(u)}</h2>
        <div className="where">{loc?.where || u?.where}{lk && ' · not in the 3D model yet'}</div>
        <Photo id={loc?.photo} alt={`Photo of ${nameOf(u)}`} wide />
        {all.length > 0 && <>
          <div className="big">
            <div><b>{all.length}</b><small>chemicals</small></div>
            <div><b style={{ color: 'var(--haz)' }}>{count('Hazardous')}</b><small>hazardous</small></div>
            <div><b>{all.filter(r => r.al).length}</b><small>to check</small></div>
          </div>
          <Bar rs={all} />
        </>}
        {sup && <><h3>Supplies here</h3><div className="sup">{sup.map(s => <span key={s}>{s}</span>)}</div></>}
        {(view.sel === 'SF' || view.sel === 'SG' || view.sel === 'SH') && <p className="where">More chemicals in the yellow cabinet under this counter.</p>}
        {all.length > 0 && <>
          <h3>{rs.length === all.length ? 'Chemicals' : `${rs.length} of ${all.length} chemicals match`}</h3>
          {rs.length ? rs.map(r => item(r)) : <div className="empty">Nothing matches the filters.</div>}
        </>}
        {!all.length && !sup && <div className="empty">No chemicals recorded here.</div>}
      </>
    );
  } else if (filtering) {
    const rs = sortR(records.filter(passes));
    const supHits = view.q ? units.filter(u => u.letter && supplies[u.letter]?.some(s => s.toLowerCase().includes(view.q))) : [];
    const eqHits = view.q ? equip.filter(e => `${e.name} ${e.code}`.toLowerCase().includes(view.q)) : [];
    const groups = {}; rs.forEach(r => (groups[r.loc] = groups[r.loc] || []).push(r));
    body = (
      <>
        <h2>{rs.length} chemical{rs.length === 1 ? '' : 's'}</h2>
        <div className="where">{[view.q && `matching “${view.q}”`, view.hz !== 'all' && view.hz.toLowerCase(), view.onlyAlerts && 'flagged to check'].filter(Boolean).join(' · ')}</div>
        {supHits.length > 0 && <>
          <h3>Supplies</h3>
          {supHits.map(u => <div key={u.key} className="lrow" onClick={() => select(u.key)}><span>{supplies[u.letter].filter(s => s.toLowerCase().includes(view.q)).join(', ')}</span><em>{u.name}</em></div>)}
        </>}
        {eqHits.length > 0 && <><h3>Equipment</h3>{eqHits.map(eqRow)}</>}
        {Object.keys(groups).length ? Object.entries(groups).map(([l, g]) => <div key={l}><div className="grp lnk" onClick={() => openLoc(l)}>{locs[l]?.name || l} · {g.length}</div>{g.map(r => item(r))}</div>) : <div className="empty">No chemicals match.</div>}
      </>
    );
  } else {
    const al = records.filter(r => r.al);
    const counts = {}; records.forEach(r => { counts[r.loc] = (counts[r.loc] || 0) + 1; });
    const byLoc = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    body = (
      <>
        <h2>Inventory at a glance</h2>
        <div className="where">Click a bench, cabinet or bottle in the model.</div>
        <div className="big">
          <div><b>{records.length}</b><small>chemicals</small></div>
          <div><b style={{ color: 'var(--haz)' }}>{records.filter(r => r.h === 'Hazardous').length}</b><small>hazardous</small></div>
          <div><b>{al.length}</b><small>to check</small></div>
        </div>
        <h3>By location</h3>
        {byLoc.map(k => { const rs = records.filter(r => r.loc === k); return <div key={k} className="lrow" onClick={() => openLoc(k)}><span>{locs[k]?.name || k}</span><em>{rs.length}</em><Bar rs={rs} /></div>; })}
        <h3>Needs attention</h3>
        <p className="where">Storage problems, expired or damaged containers and labels to fix.</p>
        {sortR(al).slice(0, 12).map(r => item(r, true))}
        {al.length > 12 && <p><button className="chip" onClick={() => setView(v => ({ ...v, onlyAlerts: true }))}>See all {al.length}</button></p>}
        <h3>Equipment</h3>
        <p className="where">Click a name to find it in the model.</p>
        {equip.map(eqRow)}
      </>
    );
  }
  return <aside className="panel" ref={ref}>{body}</aside>;
}
