import {
  ShaderFitOptions,
  ShaderMount,
  lensDistortionFragmentShader,
} from '@paper-design/shaders';

let mount: ShaderMount | null = null;
let host: HTMLElement | null = null;
let image: HTMLImageElement | null = null;

function uniforms(img: HTMLImageElement) {
  return {
    u_image: img,
    u_spread: 0.08,
    u_bias: 0.12,
    u_angle: 0.2,
    u_perspective: 0.12,
    u_count: 3,
    u_dispersion: 0.08,
    u_dispersionShift: 0.1,
    u_dispersionColor: 0.7,
    u_focusCenter: 0.25,
    u_focusEdges: 0.4,
    u_swirl: 0,
    u_noise: 0,
    u_noiseFrequency: 0,
    u_noiseOffset: 0,
    u_lensBulge: 0.22,
    u_lensCircle: 0.15,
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

export function placeHeroLens(options: {
  stage: HTMLElement;
  cover: string;
  left: number;
  top: number;
  clientX: number;
  clientY: number;
}): () => void {
  if (!host) {
    host = document.createElement('div');
    host.dataset.heroLens = '';
    host.setAttribute('aria-hidden', 'true');
    host.style.position = 'absolute';
    host.style.width = '180px';
    host.style.height = '112px';
    host.style.pointerEvents = 'none';
    host.style.zIndex = '3';
    host.style.overflow = 'hidden';
    options.stage.append(host);
  }
  const stageRect = options.stage.getBoundingClientRect();
  host.style.left = `${options.left - stageRect.left}px`;
  host.style.top = `${options.top - stageRect.top}px`;
  host.hidden = false;

  if (!image || image.src !== new URL(options.cover, window.location.origin).href) {
    image = new Image();
    image.decoding = 'async';
    image.src = options.cover;
    image.onload = () => {
      if (!host || !image) return;
      mount?.dispose();
      try {
        mount = new ShaderMount(
          host,
          lensDistortionFragmentShader,
          uniforms(image),
          { alpha: true, antialias: false, powerPreference: 'low-power' },
          0,
          0,
          1,
          180 * 112,
          ['u_image'],
        );
      } catch {
        mount = null;
      }
    };
  }

  return () => {
    mount?.dispose();
    mount = null;
    if (host) host.hidden = true;
  };
}
