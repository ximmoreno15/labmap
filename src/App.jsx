import { useCallback, useEffect, useRef, useState } from 'react';
import { loadInventory } from './lib/data.js';
import Header from './components/Header.jsx';
import Stage from './components/Stage.jsx';
import Panel from './components/Panel.jsx';

const SNAPS = [0.2, 0.55, 0.92];
const mq = () => window.matchMedia('(max-width: 860px)').matches;

export default function App() {
  const [inv, setInv] = useState(null);
  const [error, setError] = useState(null);
  const [view, setView] = useState({ sel: null, hz: 'all', onlyAlerts: false, q: '', real: true });
  const [openId, setOpenId] = useState(null);
  const [units, setUnits] = useState([]);
  const [mobile, setMobile] = useState(mq);
  const [snap, setSnap] = useState(0);
  const [drag, setDrag] = useState(null);
  const scene = useRef(null);

  useEffect(() => { loadInventory().then(setInv).catch(e => setError(e.message || String(e))); }, []);
  useEffect(() => { const m = window.matchMedia('(max-width: 860px)'); const f = () => setMobile(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);

  useEffect(() => {
    const f = () => scene.current?.setInset(mobile ? 0 : 420, mobile ? Math.max(0, SNAPS[Math.min(snap, 1)] * window.innerHeight - 110) : 0);
    f(); const t = setTimeout(f, 300); return () => clearTimeout(t);
  }, [mobile, snap, units]);

  const raise = n => setSnap(s => Math.max(s, n));
  const select = useCallback((key, id = null) => {
    setView(v => ({ ...v, sel: key }));
    setOpenId(id);
    raise(1);
    if (key) scene.current?.focus(key, id);
  }, []);
  const goHome = useCallback(() => { setOpenId(null); setView(v => ({ ...v, sel: null })); scene.current?.home(); }, []);
  const setQuery = useCallback(q => {
    setView(v => {
      if (q && v.sel) scene.current?.home();
      return { ...v, q, sel: q ? null : v.sel };
    });
    if (q) { setOpenId(null); raise(1); }
  }, []);

  /* Bottom sheet drag (phones): drag the handle, it snaps to peek / half / full. */
  const H = () => window.innerHeight;
  const onDown = e => { e.currentTarget.setPointerCapture(e.pointerId); setDrag({ y0: e.clientY, h0: SNAPS[snap] * H(), h: SNAPS[snap] * H(), moved: false }); };
  const onMove = e => { if (drag) { const h = Math.min(H() * .95, Math.max(H() * .12, drag.h0 + drag.y0 - e.clientY)); setDrag({ ...drag, h, moved: drag.moved || Math.abs(e.clientY - drag.y0) > 4 }); } };
  const onUp = () => {
    if (!drag) return;
    if (!drag.moved) setSnap(s => (s + 1) % 3);
    else { const f = drag.h / H(); setSnap(SNAPS.reduce((b, v, i) => (Math.abs(v - f) < Math.abs(SNAPS[b] - f) ? i : b), 0)); }
    setDrag(null);
  };
  const sheetH = mobile ? (drag ? drag.h : SNAPS[snap] * (typeof window !== 'undefined' ? window.innerHeight : 800)) : null;

  return (
    <div className={`app${mobile ? ' is-mobile' : ''}`} style={mobile ? { '--sheet-h': `${sheetH}px` } : undefined}>
      <Stage inv={inv} view={view} setView={setView} sceneRef={scene} onSelect={select} onUnits={setUnits} />
      <div className="overlay">
        <Header view={view} setView={setView} setQuery={setQuery} onFocus={() => mobile && raise(1)} />
        <aside className={`sheet${drag ? ' dragging' : ''}`} style={mobile ? { height: sheetH } : undefined}>
          {mobile && <div className="handle" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} role="button" aria-label="Resize panel"><i /></div>}
          <Panel inv={inv} error={error} view={view} setView={setView} units={units} openId={openId} setOpenId={setOpenId} select={select} goHome={goHome} />
        </aside>
      </div>
    </div>
  );
}
