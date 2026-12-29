// The page writes here, the 3D stage reads it every frame. No React renders involved.
export const world = {
  pointer: { x: 0, y: 0, seen: false },
  run: { step: -1, at: 0 },
  picked: 0,
  landed: 0,
  pick: () => -1,
};
export const isStacked = () => window.innerWidth < 760 || window.innerWidth / window.innerHeight < 1.1;
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
