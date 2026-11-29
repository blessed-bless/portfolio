import {
  Fog,
  Group,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Texture,
} from 'three';
import type { HeroCard } from './hero-cards';
import { HERO_CAM, heroMidIndexes, heroPlacement } from './hero-layout';
import { getLenis } from './lenis-scroll';
import { getPerfTier, isLessMotionPreferred, maxPixelRatio } from './perf';
import { subscribeTicker } from './raf-hub';

type Panel = {
  mesh: Mesh;
  material: MeshBasicMaterial;
  card: HeroCard;
  base: Vector3;
  index: number;
};

const loader = new TextureLoader();

function loadTexture(url: string): Promise<Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (texture) => {
        texture.colorSpace = SRGBColorSpace;
        texture.generateMipmaps = false;
        texture.minFilter = LinearFilter;
        texture.magFilter = LinearFilter;
        texture.anisotropy = 1;
        resolve(texture);
      },
      undefined,
      () => reject(new Error(url)),
    );
  });
}

function bend(geometry: PlaneGeometry): void {
  const position = geometry.attributes.position;
  if (!position) return;
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    position.setZ(i, -x * x * 0.22);
  }
  geometry.computeVertexNormals();
}

function readCards(stage: HTMLElement): HeroCard[] {
  const raw = stage.querySelector('[data-hero-cards]')?.textContent;
  try {
    const cards = raw ? (JSON.parse(raw) as HeroCard[]) : [];
    return Array.isArray(cards) ? cards : [];
  } catch {
    return [];
  }
}

export function mountHeroScene(stage: HTMLElement): () => void {
  const all = readCards(stage);
  if (!all.length) return () => {};
  const phone = stage.dataset.heroPhone === '1';
  const lensOn = stage.dataset.useLens === '1';
  const picked = stage.dataset.heroCount === 'mid' ? heroMidIndexes(all.length) : all.map((_, index) => index);
  const canvas = stage.querySelector<HTMLCanvasElement>('[data-hero-canvas]');
  const links = [...stage.querySelectorAll<HTMLAnchorElement>('[data-hero-link]')];
  if (!canvas) return () => {};

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      powerPreference: 'low-power',
    });
  } catch {
    return () => {};
  }
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  scene.fog = new Fog('#0d0b12', 4.2, 7.4);
  const camera = new PerspectiveCamera(HERO_CAM.fov, 1.5, 0.1, 30);
  camera.position.set(0, HERO_CAM.y, HERO_CAM.z);
  const geometry = new PlaneGeometry(HERO_CAM.planeW, HERO_CAM.planeH, 6, 1);
  bend(geometry);
  const arc = new Group();
  scene.add(arc);
  const panels: Panel[] = [];

  picked.forEach((sourceIndex) => {
    const card = all[sourceIndex];
    if (!card) return;
    const place = heroPlacement(sourceIndex, all.length);
    const material = new MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: place.opacity,
      depthWrite: Math.abs(place.t) < 0.4,
    });
    const mesh = new Mesh(geometry, material);
    mesh.position.set(place.x, place.y, place.z);
    mesh.lookAt(0, place.y, HERO_CAM.z);
    mesh.scale.setScalar(place.scale);
    arc.add(mesh);
    panels.push({ mesh, material, card, base: mesh.position.clone(), index: sourceIndex });
  });

  const pointer = new Vector2();
  const pointerTarget = new Vector2();
  let active = -1;
  let scrollTurn = 0;
  let running = true;
  let seen = true;
  let disposed = false;
  const textures: Texture[] = [];
  const corner = new Vector3();

  const resize = (): void => {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / Math.max(height, 1);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(maxPixelRatio(), phone ? 1 : 1.5));
    renderer.setSize(width, height, false);
  };

  const meshRect = (mesh: Mesh): { left: number; top: number; width: number; height: number } | null => {
    const position = mesh.geometry.getAttribute('position');
    if (!position || position.count === 0) return null;
    mesh.updateWorldMatrix(true, false);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < position.count; i += 1) {
      const x = position.getX(i);
      const y = position.getY(i);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const stageRect = stage.getBoundingClientRect();
    const xs: number[] = [];
    const ys: number[] = [];
    for (const x of [minX, maxX]) {
      for (const y of [minY, maxY]) {
        corner.set(x, y, -x * x * 0.22).applyMatrix4(mesh.matrixWorld).project(camera);
        xs.push((corner.x * 0.5 + 0.5) * stageRect.width);
        ys.push((-corner.y * 0.5 + 0.5) * stageRect.height);
      }
    }
    const left = Math.min(...xs);
    const top = Math.min(...ys);
    return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
  };

  const setActive = (index: number): void => {
    if (index === active) return;
    active = index;
    links.forEach((link) => {
      const on = index >= 0 && link.dataset.heroSlug === all[index]?.slug;
      if (on) link.dataset.active = '1';
      else delete link.dataset.active;
    });
    if (!lensOn || index < 0) {
      void import('./hero-lens').then((mod) => mod.clearHeroLens());
      return;
    }
    const panel = panels.find((item) => item.index === index);
    if (!panel) return;
    const rect = meshRect(panel.mesh);
    if (!rect) return;
    void import('./hero-lens').then((mod) => {
      if (disposed || active !== index) return;
      mod.showHeroLens({ stage, cover: panel.card.cover, rect });
    });
  };

  const onEnter = (event: Event): void => {
    const link = event.currentTarget as HTMLAnchorElement;
    const index = all.findIndex((card) => card.slug === link.dataset.heroSlug);
    setActive(index);
  };
  const onLeave = (): void => setActive(-1);

  links.forEach((link) => {
    link.addEventListener('pointerenter', onEnter);
    link.addEventListener('focus', onEnter);
    link.addEventListener('pointerleave', onLeave);
    link.addEventListener('blur', onLeave);
  });

  let trigger: { kill: () => void } | null = null;
  const hero = stage.closest<HTMLElement>('[data-hero]');
  if (!phone && hero) {
    void import('gsap').then(async ({ default: gsap }) => {
      if (disposed) return;
      const { ScrollTrigger } = await import('gsap/ScrollTrigger');
      gsap.registerPlugin(ScrollTrigger);
      const lenis = getLenis();
      const onLenis = (): void => ScrollTrigger.update();
      lenis?.on('scroll', onLenis);
      trigger = ScrollTrigger.create({
        trigger: hero,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.6,
        onUpdate: (self) => {
          scrollTurn = self.progress;
          tryReveal();
        },
      });
      const previous = trigger.kill.bind(trigger);
      trigger.kill = () => {
        lenis?.off('scroll', onLenis);
        previous();
      };
    });
  }

  const tick = (): void => {
    if (!running || !seen || disposed) return;
    pointer.lerp(pointerTarget, 0.08);
    camera.position.x += (pointer.x * 0.42 - camera.position.x) * 0.08;
    camera.position.y = HERO_CAM.y - pointer.y * 0.18;
    camera.position.z = HERO_CAM.z + scrollTurn * 1.15;
    camera.lookAt(0, 0, 0);
    arc.rotation.y = scrollTurn * 0.55 + pointer.x * 0.08;
    panels.forEach((panel) => {
      const forward = panel.index === active ? 0.55 : 0;
      panel.mesh.position.z += (panel.base.z + forward - panel.mesh.position.z) * 0.12;
    });
    renderer.render(scene, camera);
  };

  const stopTicker = subscribeTicker(tick);
  const observer = new IntersectionObserver((entries) => {
    seen = entries.some((entry) => entry.isIntersecting);
  });
  observer.observe(stage);

  const onHide = (): void => {
    running = document.visibilityState === 'visible';
  };
  const onQuiet = (): void => {
    if (getPerfTier() === 'low' || isLessMotionPreferred()) dispose();
  };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('portfolio:perf', onQuiet);
  window.addEventListener('portfolio:less-motion', onQuiet);
  window.addEventListener('resize', resize);
  resize();

  const paint = async (panel: Panel): Promise<void> => {
    try {
      const texture = await loadTexture(panel.card.cover);
      if (disposed) {
        texture.dispose();
        return;
      }
      textures.push(texture);
      panel.material.map = texture;
      panel.material.needsUpdate = true;
    } catch {
      panel.material.color.set('#2a2438');
    }
  };

  let nearestReady = false;
  let revealed = false;
  const readProgress = (): number => {
    if (!hero) return 0;
    const rect = hero.getBoundingClientRect();
    if (rect.height <= 0) return 0;
    return Math.min(1, Math.max(0, -rect.top / rect.height));
  };
  const atRest = (): boolean => {
    if (!hero) return true;
    const rect = hero.getBoundingClientRect();
    const fully = rect.top >= -16 && rect.bottom <= window.innerHeight + 16;
    return fully && readProgress() < 0.04;
  };
  const tryReveal = (): void => {
    if (!nearestReady || revealed || disposed) return;
    if (!atRest()) return;
    scrollTurn = 0;
    revealed = true;
    stage.dataset.live = '1';
  };

  const nearest = [...panels].sort((a, b) => Math.abs(a.base.z - 1.85) - Math.abs(b.base.z - 1.85));
  void (async () => {
    await Promise.all(nearest.slice(0, 3).map((panel) => paint(panel)));
    if (disposed) return;
    nearestReady = true;
    tryReveal();
    await Promise.all(nearest.slice(3).map((panel) => paint(panel)));
  })();
  window.addEventListener('scroll', tryReveal, { passive: true });

  const onPointer = (event: PointerEvent): void => {
    if (phone) return;
    const rect = stage.getBoundingClientRect();
    pointerTarget.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointerTarget.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  };
  stage.addEventListener('pointermove', onPointer);

  function dispose(): void {
    if (disposed) return;
    disposed = true;
    stopTicker();
    observer.disconnect();
    trigger?.kill();
    void import('./hero-lens').then((mod) => mod.clearHeroLens());
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('portfolio:perf', onQuiet);
    window.removeEventListener('portfolio:less-motion', onQuiet);
    window.removeEventListener('resize', resize);
    window.removeEventListener('scroll', tryReveal);
    stage.removeEventListener('pointermove', onPointer);
    links.forEach((link) => {
      link.removeEventListener('pointerenter', onEnter);
      link.removeEventListener('focus', onEnter);
      link.removeEventListener('pointerleave', onLeave);
      link.removeEventListener('blur', onLeave);
      delete link.dataset.active;
    });
    panels.forEach((panel) => {
      panel.material.map = null;
      panel.material.dispose();
    });
    scene.remove(arc);
    geometry.dispose();
    textures.forEach((texture) => texture.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
    delete stage.dataset.live;
  }

  return dispose;
}
