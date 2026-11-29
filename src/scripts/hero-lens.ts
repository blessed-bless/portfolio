import {
  ShaderFitOptions,
  ShaderMount,
  lensDistortionFragmentShader,
} from '@paper-design/shaders';

let mount: ShaderMount | null = null;
let host: HTMLElement | null = null;
let image: HTMLImageElement | null = null;
let coverUrl = '';

function uniforms(img: HTMLImageElement) {
  return {
    u_image: img,
    u_spread: 0.06,
    u_bias: 0.1,
    u_angle: 0.15,
    u_perspective: 0.08,
    u_count: 2,
    u_dispersion: 0.05,
    u_dispersionShift: 0.08,
    u_dispersionColor: 0.65,
    u_focusCenter: 0.2,
    u_focusEdges: 0.35,
    u_swirl: 0,
    u_noise: 0,
    u_noiseFrequency: 0,
    u_noiseOffset: 0,
    u_lensBulge: 0.16,
    u_lensCircle: 0.1,
    u_grainMixer: 0,
    u_grainOverlay: 0,
    u_imageX: 0,
    u_imageY: 0,
    u_fit: ShaderFitOptions.cover,
    u_scale: 1,
    u_rotation: 0,
    u_originX: 0.5,
    u_originY: 0.5,
    u_offsetX: 0,
    u_offsetY: 0,
    u_worldWidth: 0,
    u_worldHeight: 0,
  };
}

function placeHost(rect: { left: number; top: number; width: number; height: number }): void {
  if (!host) return;
  host.hidden = false;
  host.style.left = `${rect.left}px`;
  host.style.top = `${rect.top}px`;
  host.style.width = `${Math.max(1, rect.width)}px`;
  host.style.height = `${Math.max(1, rect.height)}px`;
}

export function showHeroLens(options: {
  stage: HTMLElement;
  cover: string;
  rect: { left: number; top: number; width: number; height: number };
}): void {
  if (!host || host.parentElement !== options.stage) {
    clearHeroLens();
    host = document.createElement('div');
    host.dataset.heroLens = '';
    host.setAttribute('aria-hidden', 'true');
    host.style.position = 'absolute';
    host.style.pointerEvents = 'none';
    host.style.zIndex = '2';
    host.style.overflow = 'hidden';
    options.stage.append(host);
  }
  placeHost(options.rect);
  if (coverUrl === options.cover && mount) return;
  coverUrl = options.cover;
  mount?.dispose();
  mount = null;
  const img = new Image();
  img.decoding = 'async';
  img.src = options.cover;
  image = img;
  img.onload = () => {
    if (!host || image !== img || coverUrl !== options.cover) return;
    const pixels = Math.min(280 * 175, Math.ceil(options.rect.width * options.rect.height));
    try {
      mount = new ShaderMount(
        host,
        lensDistortionFragmentShader,
        uniforms(img),
        { alpha: true, antialias: false, powerPreference: 'low-power' },
        0,
        0,
        1,
        pixels,
        ['u_image'],
      );
    } catch {
      mount = null;
    }
  };
}

export function clearHeroLens(): void {
  mount?.dispose();
  mount = null;
  image = null;
  coverUrl = '';
  host?.remove();
  host = null;
}
