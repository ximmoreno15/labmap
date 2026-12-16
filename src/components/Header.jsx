import { useEffect, useState } from 'react';
import { HV } from '../lab/layout.js';

const FILTERS = [['all', 'All'], ['Hazardous', 'Hazardous'], ['Caution', 'Caution'], ['Low', 'Low risk']];

export default function Header({ view, setView, setQuery, onFocus }) {
  const [text, setText] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setQuery(text.trim().toLowerCase()), 150);
    return () => clearTimeout(t);
  }, [text, setQuery]);

  return (
    <div className="topbar">
      <label className="searchbox">
        <span className="brand" aria-hidden="true">LAB<b>MAP</b></span>
        <input type="search" value={text} onChange={e => setText(e.target.value)} onFocus={onFocus} placeholder="Search chemical, CAS, brand…" autoComplete="off" aria-label="Search" />
        {text && <button className="clear" onClick={() => setText('')} aria-label="Clear search">×</button>}
      </label>
      <div className="chips" role="toolbar" aria-label="Filters">
        {FILTERS.map(([k, t]) => (
          <button key={k} className="chip" aria-pressed={view.hz === k} onClick={() => setView(v => ({ ...v, hz: k }))}>
            {k !== 'all' && <i className="dot" style={{ background: HV[k] }} />}{t}
          </button>
        ))}
        <button className="chip" aria-pressed={view.onlyAlerts} onClick={() => setView(v => ({ ...v, onlyAlerts: !v.onlyAlerts }))}>⚑ To check</button>
      </div>
    </div>
  );
}
