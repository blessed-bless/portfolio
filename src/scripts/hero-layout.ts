/** Shared by the poster bake and the live arc so the crossfade stays one picture. */

export const HERO_SLUGS = [
  'smena',
  'gran',
  'zerno',
  'pingo',
  'pashot',
  'fleetkit',
  'priemnaya',
  'shipcrew',
  'crawlnet',
] as const;

export const HERO_CAM = {
  z: 6.35,
  y: 0.04,
  fov: 30,
  planeW: 1.55,
  planeH: 0.97,
};

export type HeroPlacement = {
  t: number;
  x: number;
  y: number;
  z: number;
  scale: number;
  opacity: number;
  /** 0–1, center of the card in the stage. */
  left: number;
  top: number;
  /** 0–1 of the stage width. */
  width: number;
};

export function heroPlacement(index: number, count: number, aspect = 1.5): HeroPlacement {
  const t = count <= 1 ? 0 : (index - (count - 1) / 2) / ((count - 1) / 2);
  const angle = t * 0.36;
  const radius = 4.2;
  const x = Math.sin(angle) * radius * 0.92;
  const y = -Math.abs(t) * 0.22;
  const z = 1.85 - Math.abs(t) * 1.45;
  const scale = 1.12 - Math.abs(t) * 0.48;
  const opacity = Math.max(0.28, 1 - Math.abs(t) * 0.62);
  const tan = Math.tan((HERO_CAM.fov * Math.PI) / 360);
  const cz = HERO_CAM.z - z;
  const ndcX = x / cz / tan / aspect;
  const ndcY = (y - HERO_CAM.y) / cz / tan;
  const ndcW = (HERO_CAM.planeW * scale) / cz / tan / aspect;
  return {
    t,
    x,
    y,
    z,
    scale,
    opacity,
    left: ndcX * 0.5 + 0.5,
    top: -ndcY * 0.5 + 0.5,
    width: ndcW / 2,
  };
}

/** Center card plus neighbours. Keeps Pashot in the middle on mid. */
export function heroMidIndexes(count: number): number[] {
  const center = Math.floor((count - 1) / 2);
  return [center - 2, center - 1, center, center + 1, center + 2].filter(
    (index) => index >= 0 && index < count,
  );
}
