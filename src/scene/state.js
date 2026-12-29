// Shared between the page and the 3D scene. Plain object: read every frame, never triggers a render.
export const world = {
  pointer: { x: 0, y: 0, seen: false },
  weights: { hero: 1, hive: 0, lore: 0, work: 0, contact: 0 },
  color: '#ffe89a',
  // The Hive run: which bot is busy, and when the task left for it.
  run: { step: -1, from: -1, at: 0 },
  // A coloured ring travelling through the comb. { x, z, at, color }
  wave: null,
  onPickBot: null,
};

// Phones and portrait tablets get the stacked layout. Keep in step with the media query in styles.css.
export const isStacked = () => window.innerWidth < 760 || window.innerWidth / window.innerHeight < 1.2;

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
