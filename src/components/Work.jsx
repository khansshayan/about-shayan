import { useEffect, useRef, useState } from 'react';
import { WORK } from '../data/portfolio';

// Tilts the screenshots as one physical object, following the pointer.
function Shots({ item }) {
  const ref = useRef(null);
  const move = (e) => {
    if (e.pointerType === 'touch') return;
    const b = ref.current.getBoundingClientRect();
    ref.current.style.setProperty('--rx', `${((e.clientY - b.top) / b.height - 0.5) * -14}deg`);
    ref.current.style.setProperty('--ry', `${((e.clientX - b.left) / b.width - 0.5) * 18}deg`);
  };
  const rest = () => { ref.current.style.removeProperty('--rx'); ref.current.style.removeProperty('--ry'); };
  return (
    <div className={`shots shots-${item.shape}`} ref={ref} onPointerMove={move} onPointerLeave={rest}>
      <div className="shots-body">
        {item.shots.map((s) => <img key={s.src} src={s.src} alt={s.alt} loading="lazy" />)}
      </div>
    </div>
  );
}

function Details({ item, onClose }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} className="sheet" aria-label={item.name} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div className="sheet-in">
        <button type="button" className="sheet-close" onClick={() => ref.current.close()}>Close</button>
        <h3>{item.name}</h3>
        {item.features && <><h4>What it does</h4><ul>{item.features.map((f) => <li key={f}>{f}</li>)}</ul></>}
        <h4>How it’s built</h4>
        <ul>{item.details.map((d) => <li key={d}>{d}</li>)}</ul>
      </div>
    </dialog>
  );
}

export function Work() {
  const [open, setOpen] = useState(null);
  return (
    <section className="work" id="work" aria-labelledby="work-title">
      <h2 id="work-title">Things I’ve built</h2>
      {WORK.map((w) => (
        <article className="piece" key={w.slug} style={{ '--c': w.color }}>
          <div className="piece-copy">
            <h3>{w.name}</h3>
            <p>{w.line}</p>
            <ul className="stack">{w.stack.map((s) => <li key={s}>{s}</li>)}</ul>
            <div className="acts">
              {w.links.map((l, i) => (
                <a key={l.url} className={i ? 'btn btn-light' : 'btn'} href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>
              ))}
              <button type="button" className="btn btn-light" onClick={() => setOpen(w)}>How it works</button>
            </div>
          </div>
          <Shots item={w} />
        </article>
      ))}
      {open && <Details item={open} onClose={() => setOpen(null)} />}
    </section>
  );
}
