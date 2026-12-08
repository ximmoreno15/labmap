import { useEffect, useState } from 'react';
import { HV } from '../lab/layout.js';

const FILTERS = [['all', 'All'], ['Hazardous', 'Hazardous'], ['Caution', 'Caution'], ['Low', 'Low']];

export default function Header({ sub, view, setView, setQuery }) {
  const [text, setText] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setQuery(text.trim().toLowerCase()), 150);
    return () => clearTimeout(t);
  }, [text, setQuery]);

  return (
    <header className="top">
      <div className="ttl">
        <h1>Lab 0458.1 chemicals</h1>
        <div className="sub">{sub}</div>
      </div>
      <div className="search">
        <input id="q" type="search" value={text} onChange={e => setText(e.target.value)} placeholder="Search a chemical, CAS, supply or equipment" autoComplete="off" aria-label="Search" />
      </div>
      <div className="chips">
        {FILTERS.map(([k, t]) => (
          <button key={k} className="chip" aria-pressed={view.hz === k} onClick={() => setView(v => ({ ...v, hz: k }))}>
            {k !== 'all' && <i className="dot" style={{ background: HV[k] }} />}{t}
          </button>
        ))}
        <button className="chip" aria-pressed={view.onlyAlerts} onClick={() => setView(v => ({ ...v, onlyAlerts: !v.onlyAlerts }))}>To check</button>
      </div>
    </header>
  );
}
