import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadInventory } from './lib/data.js';
import Header from './components/Header.jsx';
import Stage from './components/Stage.jsx';
import Panel from './components/Panel.jsx';

export default function App() {
  const [inv, setInv] = useState(null);
  const [error, setError] = useState(null);
  const [view, setView] = useState({ sel: null, hz: 'all', onlyAlerts: false, q: '', real: true });
  const [openId, setOpenId] = useState(null);
  const [units, setUnits] = useState([]);
  const scene = useRef(null);

  useEffect(() => {
    loadInventory().then(setInv).catch(e => setError(e.message || String(e)));
  }, []);

  const select = useCallback((key, id = null) => {
    setView(v => ({ ...v, sel: key }));
    setOpenId(id);
    if (key) scene.current?.focus(key, id);
  }, []);

  const goHome = useCallback(() => { select(null); scene.current?.home(); }, [select]);

  const setQuery = useCallback(q => {
    setView(v => {
      if (q && v.sel) scene.current?.home();
      return { ...v, q, sel: q ? null : v.sel };
    });
  }, []);

  const sub = useMemo(() => {
    if (error) return 'Could not load the inventory.';
    if (!inv) return 'Loading inventory…';
    const n = new Set(inv.records.map(r => r.loc)).size;
    return `Room 0458.1 · ${inv.records.length} chemicals in ${n} locations`;
  }, [inv, error]);

  return (
    <div className="app">
      <Header sub={sub} view={view} setView={setView} setQuery={setQuery} />
      <div className="main">
        <Stage inv={inv} view={view} setView={setView} sceneRef={scene} onSelect={select} onUnits={setUnits} />
        <Panel inv={inv} error={error} view={view} setView={setView} units={units} openId={openId} setOpenId={setOpenId} select={select} goHome={goHome} />
      </div>
    </div>
  );
}
