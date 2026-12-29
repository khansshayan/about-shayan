import { useEffect, useRef, useState } from 'react';
import { PROFILE } from './data/portfolio';
import { createStage } from './stage/stage';
import { world } from './stage/world';
import { Hero } from './components/Hero';
import { Hive } from './components/Hive';
import { Lore } from './components/Lore';
import { Work } from './components/Work';
import { Contact } from './components/Contact';

// The studio backdrop per section: paper colour, then the light spilling in from the left and right.
const GROUNDS = {
  hero: ['#eceff0', '#ffc4a8', '#b4d6ff'],
  hive: ['#e3edf4', '#e3edf4', '#e3edf4'],
  lore: ['#f2e9e4', '#ffd49a', '#ffb9a3'],
  work: ['#f1f3f3', '#f1f3f3', '#f1f3f3'],
  contact: ['#e8efec', '#ffd98a', '#a9dccb'],
};
const KEYS = Object.keys(GROUNDS);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

function useBackdrop(ground) {
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const vh = window.innerHeight;
      ground.current.parentElement.style.setProperty('--hero', Math.max(0, 1 - window.scrollY / (vh * 0.4)).toFixed(3));
      const enter = KEYS.map((k, i) => (i ? smooth((0.9 - document.getElementById(k).getBoundingClientRect().top / vh) / 0.7) : 1));
      ['--paper', '--left', '--right'].forEach((name, j) => {
        const mix = [0, 0, 0];
        KEYS.forEach((k, i) => { const w = Math.max(0, enter[i] - (enter[i + 1] ?? 0)); rgb(GROUNDS[k][j]).forEach((c, n) => { mix[n] += c * w; }); });
        ground.current.style.setProperty(name, `rgb(${mix.map((c) => Math.round(c)).join(' ')})`);
      });
    };
    const ask = () => { raf ||= requestAnimationFrame(read); };
    const move = (e) => {
      if (e.pointerType === 'touch' && e.type === 'pointermove') return;
      world.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      world.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
      if (e.pointerType !== 'touch') world.pointer.seen = true;
    };
    read();
    const on = [['scroll', ask], ['resize', ask], ['pointermove', move], ['pointerdown', move]];
    on.forEach(([n, f]) => window.addEventListener(n, f, { passive: true }));
    return () => { cancelAnimationFrame(raf); on.forEach(([n, f]) => window.removeEventListener(n, f)); };
  }, [ground]);
}

export default function App() {
  const canvas = useRef(null);
  const ground = useRef(null);
  const [state, setState] = useState('loading');
  useBackdrop(ground);

  useEffect(() => {
    try { return createStage(canvas.current, (ok) => setState(ok ? 'ready' : 'flat')); } catch (e) { console.error(e); setState('flat'); return undefined; }
  }, []);

  return (
    <div className={`page is-${state}`}>
      <a className="skip" href="#hive">Skip to content</a>
      <div className="ground" ref={ground} aria-hidden="true" />
      <div className="stage" aria-hidden="true">
        <canvas ref={canvas} />
        {state === 'flat' && <img src="./bust/bust.webp" alt="" />}
      </div>
      {state === 'loading' && <p className="loading" role="status">Setting up the studio</p>}
      <header className="bar">
        <a className="bar-name" href="#hero">{PROFILE.name}</a>
        <nav aria-label="Sections">
          <a href="#hive">Hive</a>
          <a href="#lore">Lore</a>
          <a href="#work">Work</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>
      <main>
        <Hero />
        <Hive />
        <Lore />
        <Work />
        <Contact />
      </main>
      <div className="grain" aria-hidden="true" />
    </div>
  );
}
