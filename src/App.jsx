import { useCallback, useEffect, useState } from 'react';
import { PROFILE } from './data/portfolio';
import { SceneCanvas } from './scene/SceneCanvas';
import { world } from './scene/state';
import { Hero } from './components/Hero';
import { Hive } from './components/Hive';
import { Lore } from './components/Lore';
import { Work } from './components/Work';
import { Contact } from './components/Contact';

const GROUNDS = { hero: '#ffe89a', hive: '#cfe8ff', lore: '#ffdbe9', work: '#d3f5e4', contact: '#ffe89a' };
const KEYS = Object.keys(GROUNDS);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

// Works out how much each section owns the screen; the scene and the page colour both follow it.
function useStage() {
  useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const vh = window.innerHeight;
      const enter = KEYS.map((k, i) => {
        if (!i) return 1;
        const el = document.getElementById(k);
        return el ? smooth((0.85 - el.getBoundingClientRect().top / vh) / 0.6) : 0;
      });
      const mix = [0, 0, 0];
      KEYS.forEach((k, i) => {
        const w = Math.max(0, enter[i] - (enter[i + 1] ?? 0));
        world.weights[k] = w;
        rgb(GROUNDS[k]).forEach((c, j) => { mix[j] += c * w; });
      });
      world.color = `#${mix.map((c) => Math.round(Math.min(255, c)).toString(16).padStart(2, '0')).join('')}`;
      document.body.style.backgroundColor = world.color;
    };
    const ask = () => { raf ||= requestAnimationFrame(read); };
    const move = (e) => {
      world.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      world.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
      world.pointer.seen = true;
    };
    read();
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', move, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', ask);
      window.removeEventListener('resize', ask);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', move);
    };
  }, []);
}

export default function App() {
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  useStage();

  return (
    <div className={ready ? 'page is-ready' : 'page'}>
      <a className="skip" href="#hive">Skip to content</a>
      <SceneCanvas onReady={onReady} />
      <header className="bar">
        <a className="bar-name" href="#hero">
          <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 8h28l14 24-14 24H18L4 32z" fill="#ffc21a" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" /><circle cx="24" cy="32" r="5" fill="currentColor" /><circle cx="40" cy="32" r="5" fill="currentColor" /></svg>
          <span>{PROFILE.name}</span>
        </a>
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
    </div>
  );
}
