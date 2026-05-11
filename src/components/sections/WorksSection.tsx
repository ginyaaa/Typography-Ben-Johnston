import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { lenisRef } from '../../utils/lenisRef';
import './WorksSection.css';

gsap.registerPlugin(ScrollTrigger);

const CANVAS_W = 1440;
const CANVAS_H = 2850;

// images 1-18 in public (no 13)
const IMAGES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18];

// Figma resting rotations for W O R K S
const FINAL_ROTATIONS = [0, -10.16, 18.85, -9.61, 20.73];

export function WorksSection() {
  const sectionRef    = useRef<HTMLDivElement>(null);
  const innerRef      = useRef<HTMLDivElement>(null);
  const threeCanvas   = useRef<HTMLCanvasElement>(null);

  const wRef = useRef<HTMLParagraphElement>(null);
  const oRef = useRef<HTMLParagraphElement>(null);
  const rRef = useRef<HTMLParagraphElement>(null);
  const kRef = useRef<HTMLParagraphElement>(null);
  const sRef = useRef<HTMLParagraphElement>(null);

  const [scale, setScale] = useState(1);

  // ── Responsive scale + section height ────────────────────────────────────
  useEffect(() => {
    const calc = () => {
      const s = Math.min(1, window.innerWidth / CANVAS_W);
      setScale(s);
      if (sectionRef.current) sectionRef.current.style.height = `${CANVAS_H * s}px`;
    };
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);

  useEffect(() => {
    if (innerRef.current) innerRef.current.style.setProperty('--works-scale', String(scale));
  }, [scale]);

  // ── Three.js CODESCROLL cylinder (exact v2 code, adapted for React) ───────
  useEffect(() => {
    const canvas  = threeCanvas.current;
    const section = sectionRef?.current;
    if (!canvas || !section) return;

    // ── scene / camera / renderer ─────────────────────────────────────────
    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, section?.offsetWidth / Math.max(1, section?.offsetHeight), 0.1, 1000);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(section.offsetWidth, section.offsetHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.setScissorTest(true);

    // Gap between right edge of WORKS letters and left edge of text boxes (canvas-space px)
    const GAP_LEFT_CANVAS  = 420;   // right of letters column
    const GAP_RIGHT_CANVAS = 1147;  // left of text column
    // Vertical: top of W letter → bottom of S letter
    const V_TOP_CANVAS    = 696;    // W top: 871 - 175
    const V_BOTTOM_CANVAS = 2584;   // S bottom: 2409 + 175

    function updateGapBounds() {
      const sw = section?.offsetWidth ?? CANVAS_W;
      const sh = section?.offsetHeight ?? CANVAS_H;
      const s  = Math.min(1, sw / CANVAS_W);
      const gl  = Math.round(GAP_LEFT_CANVAS  * s);
      const gw  = Math.round((GAP_RIGHT_CANVAS - GAP_LEFT_CANVAS) * s);
      const vt  = Math.round(V_TOP_CANVAS    * s);
      const vh  = Math.round((V_BOTTOM_CANVAS - V_TOP_CANVAS)    * s);
      // WebGL y=0 is at canvas bottom
      const vyB = sh - vt - vh;
      renderer.setScissor(gl, vyB, gw, vh);
      renderer.setViewport(gl, vyB, gw, vh);
      camera.aspect = gw / Math.max(1, vh);
      camera.updateProjectionMatrix();
    }

    updateGapBounds();

    const galleryGroup = new THREE.Group();
    scene.add(galleryGroup);

    const radius   = 6;
    const height   = 30;
    const segments = 30;

    const cylinderGeometry = new THREE.CylinderGeometry(
      radius, radius, height, segments, 1, true,
    );
    const cylinderMaterial = new THREE.MeshPhongMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const cylinderMesh = new THREE.Mesh(cylinderGeometry, cylinderMaterial);
    galleryGroup.add(cylinderMesh);

    const textureLoader = new THREE.TextureLoader();

    function loadImageTexture(imageNumber: number): Promise<THREE.Texture> {
      return new Promise((resolve) => {
        textureLoader.load(`/${imageNumber}.svg`, (t) => {
          t.generateMipmaps = true;
          t.minFilter = THREE.LinearMipmapLinearFilter;
          t.magFilter = THREE.LinearFilter;
          t.anisotropy = renderer.capabilities.getMaxAnisotropy();
          resolve(t);
        });
      });
    }

    function createCurvedPlane(
      pw: number, ph: number, pr: number, ps: number,
    ): THREE.BufferGeometry {
      const geometry  = new THREE.BufferGeometry();
      const vertices: number[] = [];
      const indices:  number[] = [];
      const uvs:      number[] = [];

      const segmentsX = ps * 4;
      const segmentsY = Math.floor(ph * 12);
      const theta     = pw / pr;

      for (let y = 0; y <= segmentsY; y++) {
        const yPos = (y / segmentsY - 0.5) * ph;
        for (let x = 0; x <= segmentsX; x++) {
          const xAngle = (x / segmentsX - 0.5) * theta;
          const xPos   = Math.sin(xAngle) * pr;
          const zPos   = Math.cos(xAngle) * pr;
          vertices.push(xPos, yPos, zPos);
          uvs.push((x / segmentsX) * 0.8 + 0.1, y / segmentsY);
        }
      }

      for (let y = 0; y < segmentsY; y++) {
        for (let x = 0; x < segmentsX; x++) {
          const a = x +     (segmentsX + 1) * y;
          const b = x +     (segmentsX + 1) * (y + 1);
          const c = x + 1 + (segmentsX + 1) * (y + 1);
          const d = x + 1 + (segmentsX + 1) * y;
          indices.push(a, b, d);
          indices.push(b, c, d);
        }
      }

      geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      geometry.setAttribute('uv',       new THREE.Float32BufferAttribute(uvs, 2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      return geometry;
    }

    const numVerticalSections = 20;
    const blocksPerSection    = 5;
    const verticalSpacing     = 5;
    const blocks: THREE.Group[] = [];

    const totalBlockHeight = numVerticalSections * verticalSpacing;
    const heightBuffer     = (height - totalBlockHeight) / 2;
    const startY           = -height / 2 + heightBuffer + verticalSpacing;

    const sectionAngle    = (Math.PI * 2) / blocksPerSection;
    const maxRandomAngle  = sectionAngle * 0.3;

    let imageIdx = 0;

    async function createBlock(
      baseY: number, yOffset: number, _sec: number, blockIndex: number,
    ): Promise<THREE.Group> {
      const blockGeometry = createCurvedPlane(2.5, 1.75, radius, 10);
      const imgNum        = IMAGES[imageIdx % IMAGES.length];
      imageIdx++;
      const texture = await loadImageTexture(imgNum);

      const blockMaterial = new THREE.MeshPhongMaterial({
        map: texture,
        side: THREE.DoubleSide,
        toneMapped: false,
      });

      const block = new THREE.Mesh(blockGeometry, blockMaterial);
      block.position.y = baseY + yOffset;

      const blockContainer = new THREE.Group();
      const baseAngle         = sectionAngle * blockIndex;
      const randomAngleOffset = (Math.random() * 2 - 1) * maxRandomAngle;
      blockContainer.rotation.y = baseAngle + randomAngleOffset;
      blockContainer.add(block);
      return blockContainer;
    }

    async function initializeBlocks() {
      for (let sec = 0; sec < numVerticalSections; sec++) {
        const baseY = startY + sec * verticalSpacing;
        for (let i = 0; i < blocksPerSection; i++) {
          const yOffset = Math.random() * 0.2 - 0.1;
          const bc = await createBlock(baseY, yOffset, sec, i);
          blocks.push(bc);
          galleryGroup.add(bc);
        }
      }
    }

    initializeBlocks();

    const ambientLight = new THREE.AmbientLight(0xffffff, 1);
    scene.add(ambientLight);

    camera.position.z = 12;
    camera.position.y = 0;

    let currentScroll    = 0;
    let rotationSpeed    = 0;
    const baseRotationSpeed = 0.0025;

    const lenis = lenisRef.current;
    const onScroll = (e: { velocity: number }) => {
      currentScroll = window.pageYOffset;
      rotationSpeed = e.velocity * 0.005;
    };
    lenis?.on('scroll', onScroll);

    let rafId: number;
    function animate() {
      rafId = requestAnimationFrame(animate);

      // section-relative camera travel
      const sectionTop     = section?.offsetTop ?? CANVAS_H;
      const sectionRange   = Math.max(1, section?.offsetHeight ?? CANVAS_H - window.innerHeight);
      const scrollFraction = Math.max(0, Math.min(1, (currentScroll - sectionTop) / sectionRange));
      const targetY        = scrollFraction * height - height / 2;
      camera.position.y    = -targetY;

      galleryGroup.rotation.y += baseRotationSpeed + rotationSpeed;
      rotationSpeed *= 0.9; // decay (original: *=2, corrected for usability)

      renderer.render(scene, camera);
    }

    function onWindowResize() {
      const nw = section?.offsetWidth ?? CANVAS_W;
      const nh = section?.offsetHeight ?? CANVAS_H;
      renderer.setSize(nw, nh);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      updateGapBounds();
    }

    window.addEventListener('resize', onWindowResize);
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      lenis?.off('scroll', onScroll);
      window.removeEventListener('resize', onWindowResize);
      renderer.dispose();
    };
  }, []);

  // ── GSAP pendulum animation — sequential per scroll position ─────────────
  useEffect(() => {
    const letterEls = [wRef, oRef, rRef, kRef, sRef]
      .map((r) => r.current)
      .filter((el): el is HTMLParagraphElement => el !== null);

    // Each letter's wrap centre-y in canvas-space px (matching WorksSection.css)
    // W=871, O=1238, R=1605, K=2072, S=2409
    const LETTER_CENTER_Y = [871, 1238, 1605, 2072, 2409];

    gsap.set(letterEls, { transformOrigin: 'top center', rotation: 90, opacity: 0 });

    const triggers: ReturnType<typeof ScrollTrigger.create>[] = [];

    letterEls.forEach((el, i) => {
      // Convert canvas-space y to section-relative y at current scale
      const getScrollStart = () => {
        const s = Math.min(1, window.innerWidth / CANVAS_W);
        const yInSection = LETTER_CENTER_Y[i] * s;
        return yInSection;
      };

      const st = ScrollTrigger.create({
        trigger: sectionRef.current,
        // start when the letter's position enters 80% of viewport
        start: () => `top+=${Math.max(0, getScrollStart() - window.innerHeight * 0.8)} top`,
        once: true,
        invalidateOnRefresh: true,
        onEnter: () => {
          gsap.to(el, {
            rotation: FINAL_ROTATIONS[i],
            opacity: 1,
            duration: 1,
            ease: 'elastic.out(1, 0.5)',
            onComplete: i === letterEls.length - 1 ? () => {
              // After S (last letter) swings in, fade in the cylinder
              gsap.to(threeCanvas.current, { opacity: 1, duration: 0.8, ease: 'power2.out' });
            } : undefined,
          });
        },
      });
      triggers.push(st);
    });

    return () => {
      triggers.forEach(st => st.kill());
    };
  }, []);

  return (
    <section className="works-section" ref={sectionRef} id="work">
      {/* Three.js canvas lives directly in section, NOT inside scaled inner */}

      <div className="works-inner" ref={innerRef}>
        {/* ── WORKS letters ── */}
        <div className="works-wrap works-w-wrap">
          <p className="works-letter" ref={wRef}>W</p>
        </div>
        <div className="works-wrap works-o-wrap">
          <p className="works-letter" ref={oRef}>O</p>
        </div>
        <div className="works-wrap works-r-wrap">
          <p className="works-letter" ref={rRef}>R</p>
        </div>
        <div className="works-wrap works-k-wrap">
          <p className="works-letter" ref={kRef}>K</p>
        </div>
        <div className="works-wrap works-s-wrap">
          <p className="works-letter" ref={sRef}>S</p>
        </div>

        <canvas className="works-threejs-canvas" ref={threeCanvas} />

        {/* ── Text blocks ── */}
        <div className="works-text works-text-1">
          <p>
            Johnston's most significant contribution to typography is his
            development of large, site-specific typographic{' '}
            <span className="works-red">murals</span> that use color,{' '}
            <span className="works-red">shadow</span>, and{' '}
            <span className="works-red">perspective</span> to create
            convincing architectural illusions.
          </p>
        </div>

        <div className="works-text works-text-2">
          <p>
            By doing so, he reframes letterforms as{' '}
            <span className="works-red">architectural</span> elements and
            optical devices, making typography itself the subject of urban
            intervention rather than a secondary layer applied to an existing
            surface.
          </p>
        </div>

        <div className="works-text works-text-3">
          <p>
            These works transform simple phrases—such as “Protect What You
            Love,” “Relax” “Good Vibes” or “Rise,” —into{' '}
            <span className="works-red">sculptural</span> forms that appear to
            peel, <span className="works-red">ripple</span>,{' '}
            <span className="works-red">interlock</span>, or{' '}
            <span className="works-red">float</span> away from otherwise flat
            faces, using nothing more than paint, light logic, and carefully
            constructed <span className="works-red">letterforms</span>.
          </p>
        </div>
      </div>
    </section>
  );
}


