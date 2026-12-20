import { useEffect, useRef } from 'react';
import { createLabScene } from '../lab/scene.js';
import { HV, HZ } from '../lab/layout.js';

export default function Stage({ inv, view, setView, sceneRef, onSelect, onUnits }) {
  const stage = useRef(null), canvas = useRef(null), labels = useRef(null), tip = useRef(null);
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;

  useEffect(() => {
    const s = createLabScene({ stage: stage.current, canvas: canvas.current, labelsEl: labels.current, tipEl: tip.current, onSelect: (k, id) => selectRef.current(k, id) });
    sceneRef.current = s;
    onUnits([...s.units, ...s.equipment.map(e => ({ ...e, equip: true })), ...s.drawers.map(d => ({ ...d, drawer: true }))]);
    return () => { s.dispose(); sceneRef.current = null; };
  }, [sceneRef, onUnits]);

  useEffect(() => {
    if (inv) sceneRef.current?.setData(inv.records, Object.fromEntries(Object.entries(inv.locs).map(([k, l]) => [k, l.name])));
  }, [inv, sceneRef]);

  useEffect(() => { sceneRef.current?.setState(view); }, [view, inv, sceneRef]);

  return (
    <div className="stage" ref={stage}>
      <canvas ref={canvas} className="gl" />
      <div className="labels" ref={labels} />
      <div className="views">
        <button className="chip" onClick={() => sceneRef.current?.home()}>3D</button>
        <button className="chip" onClick={() => sceneRef.current?.plan()}>Plan</button>
        <button className="chip" aria-pressed={!view.real} onClick={() => setView(v => ({ ...v, real: !v.real }))}>Hazard view</button>
      </div>
      <details className="legend">
        <summary>Legend</summary>
        {view.real ? (
          <>
            <span><i className="dot ring" style={{ background: '#f5f4ef' }} />Plastic jar · powder</span>
            <span><i className="dot" style={{ background: '#6a3511' }} />Amber glass · solvent</span>
            <span><i className="dot ring" style={{ background: '#dfe6e2' }} />Bottle · solution</span>
            <span className="muted">Ring at the base: {HZ.map(h => <i key={h} className="dot" title={h} style={{ background: HV[h] }} />)} hazard</span>
          </>
        ) : HZ.map(h => <span key={h}><i className="dot" style={{ background: HV[h] }} />{h}</span>)}
      </details>
      <div className="tip" ref={tip} hidden />
    </div>
  );
}
