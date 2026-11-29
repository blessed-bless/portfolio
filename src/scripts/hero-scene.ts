import {
  Fog,
  Group,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  WebGLRenderer,
  type Texture,
} from 'three';
import type { HeroCard } from './hero-cards';
import { getLenis } from './lenis-scroll';
import { maxPixelRatio } from './perf';
import { subscribeTicker } from './raf-hub';

type Panel = {
  mesh: Mesh;
  material: MeshBasicMaterial;
  card: HeroCard;
  baseZ: number;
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
    position.setZ(i, -x * x * 0.35);
  }
  geometry.computeVertexNormals();
}

export function mountHeroScene(stage: HTMLElement): () => void {
  const raw = stage.querySelector<HTMLScriptElement>('[data-hero-cards]')?.textContent;
  const phone = stage.dataset.heroPhone === '1';
  const lensOn = stage.dataset.heroLens === '1';
  let cards: HeroCard[] = [];
  try {
    cards = raw ? (JSON.parse(raw) as HeroCard[]) : [];
  } catch {
    cards = [];
  }
  if (stage.dataset.heroCount === 'mid') cards = cards.filter((_, index) => index % 2 === 0).slice(0, 6);
  if (!cards.length) return () => {};

  const canvas = stage.querySelector<HTMLCanvasElement>('[data-hero-canvas]');
  const caption = stage.querySelector<HTMLElement>('[data-hero-caption]');
  const links = [...stage.querySelectorAll<HTMLAnchorElement>('[data-hero-link]')];
  if (!canvas) return () => {};

  const scene = new Scene();
  scene.fog = new Fog('#0d0b12', 5.5, 12.5);
  const camera = new PerspectiveCamera(32, 1, 0.1, 30);
  camera.position.set(0, 0.05, 6.5);
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: phone ? 'low-power' : 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);

  const geometry = new PlaneGeometry(1.72, 1.08, 8, 1);
  bend(geometry);
  const arc = new Group();
  scene.add(arc);
  const panels: Panel[] = [];
  const n = cards.length;

  cards.forEach((card, index) => {
    const t = n === 1 ? 0 : (index - (n - 1) / 2) / ((n - 1) / 2);
    const material = new MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 1 - Math.abs(t) * 0.42,
      depthWrite: Math.abs(t) < 0.55,
    });
    const mesh = new Mesh(geometry, material);
    const angle = t * 0.52;
    const radius = 4.4;
    mesh.position.set(Math.sin(angle) * radius * 1.25, -Math.abs(t) * 0.22, Math.cos(angle) * radius - radius * 0.72);
    mesh.lookAt(0, mesh.position.y, 6.2);
    const scale = 1 - Math.abs(t) * 0.34;
    mesh.scale.setScalar(scale);
    mesh.userData.card = card;
    arc.add(mesh);
    panels.push({ mesh, material, card, baseZ: mesh.position.z });
  });

  const pointer = new Vector2(0, 0);
  const pointerTarget = new Vector2(0, 0);
  const raycaster = new Raycaster();
  let active = -1;
  let scrollTurn = 0;
  let spin = 0;
  let running = true;
  let seen = true;
  let lensStop: (() => void) | null = null;
  let disposed = false;
  const textures: Texture[] = [];

  const resize = (): void => {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(phone ? 1 : maxPixelRatio());
    renderer.setSize(width, height, false);
  };

  const setActive = (index: number): void => {
    if (index === active) return;
    active = index;
    links.forEach((link, linkIndex) => {
      const on = cards[index] && link.dataset.heroSlug === cards[index]?.slug;
      link.toggleAttribute('data-active', Boolean(on));
      if (!on) link.removeAttribute('data-active');
      void linkIndex;
    });
    const card = cards[index];
    if (caption) {
      if (!card) {
        caption.hidden = true;
        caption.textContent = '';
      } else {
        caption.hidden = false;
        caption.textContent = `${card.title} · ${card.category}`;
      }
    }
  };

  const hideLens = (): void => {
    lensStop?.();
    lensStop = null;
  };

  const showLens = (panel: Panel, event: PointerEvent): void => {
    if (!lensOn) return;
    const rect = canvas.getBoundingClientRect();
    void import('./hero-lens').then((mod) => {
      if (disposed || active < 0 || panels[active] !== panel) return;
      lensStop = mod.placeHeroLens({
        stage,
        cover: panel.card.cover,
        left: rect.left + event.clientX - rect.left - 90,
        top: rect.top + event.clientY - rect.top - 56,
        clientX: event.clientX,
        clientY: event.clientY,
      });
    });
  };

  const onPointer = (event: PointerEvent): void => {
    if (phone) return;
    const rect = canvas.getBoundingClientRect();
    pointerTarget.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointerTarget.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerTarget, camera);
    const hits = raycaster.intersectObjects(panels.map((panel) => panel.mesh));
    const hit = hits[0]?.object as Mesh | undefined;
    const index = hit ? panels.findIndex((panel) => panel.mesh === hit) : -1;
    setActive(index);
    if (index >= 0) showLens(panels[index]!, event);
    else hideLens();
  };

  const onLeave = (): void => {
    pointerTarget.set(0, 0);
    setActive(-1);
    hideLens();
  };

  const onClick = (): void => {
    const card = cards[active];
    if (!card || phone) return;
    window.location.assign(card.href);
  };

  let trigger: { kill: () => void } | null = null;
  const hero = stage.closest<HTMLElement>('[data-hero]');
  void import('gsap').then(async ({ default: gsap }) => {
    if (disposed || phone || !hero) return;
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
      },
    });
    const previous = trigger.kill.bind(trigger);
    trigger.kill = () => {
      lenis?.off('scroll', onLenis);
      previous();
    };
  });

  const tick = (_time: number, delta: number): void => {
    if (!running || !seen || disposed) return;
    pointer.lerp(pointerTarget, 0.08);
    if (phone) spin += delta * 0.00008;
    camera.position.x += (pointer.x * 0.55 - camera.position.x) * 0.08;
    camera.position.y += (0.15 - pointer.y * 0.28 - camera.position.y) * 0.08;
    camera.position.z = 6.5 + scrollTurn * 1.35;
    camera.lookAt(0, 0, 0);
    arc.rotation.y = scrollTurn * 0.7 + spin + (phone ? 0 : pointer.x * 0.12);
    panels.forEach((panel, index) => {
      const forward = index === active ? 0.85 : 0;
      panel.mesh.position.z += (panel.baseZ + forward - panel.mesh.position.z) * 0.12;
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
  document.addEventListener('visibilitychange', onHide);
  canvas.addEventListener('pointermove', onPointer);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('click', onClick);
  window.addEventListener('resize', resize);
  resize();

  void (async () => {
    for (const panel of panels) {
      if (disposed) return;
      try {
        const texture = await loadTexture(panel.card.cover);
        textures.push(texture);
        panel.material.map = texture;
        panel.material.needsUpdate = true;
      } catch {
        panel.material.color.set('#2a2438');
      }
    }
    if (!disposed) stage.dataset.live = '1';
  })();

  return () => {
    disposed = true;
    stopTicker();
    observer.disconnect();
    trigger?.kill();
    hideLens();
    document.removeEventListener('visibilitychange', onHide);
    canvas.removeEventListener('pointermove', onPointer);
    canvas.removeEventListener('pointerleave', onLeave);
    canvas.removeEventListener('click', onClick);
    window.removeEventListener('resize', resize);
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
  };
}
