import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './ImpactSection.css';

gsap.registerPlugin(ScrollTrigger, SplitText);

const WARP_IMAGES = ['alldream', 'brightside', 'soda', 'peace', 'ripple', 'toronto', 'wave'];


// Inner canvas width — same pattern as WHO / WORKS sections
const CANVAS_W = 1440;

export function ImpactSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const innerRef   = useRef<HTMLDivElement>(null);

  // ── 1. CODESTRETCH
  const stretchSectionRef = useRef<HTMLDivElement>(null);
  const impactWhiteRef    = useRef<HTMLParagraphElement>(null);

  // ── 2. CODECLIMB
  const climbSectionRef = useRef<HTMLDivElement>(null);
  const text1Ref        = useRef<HTMLParagraphElement>(null);
  const text2Ref        = useRef<HTMLParagraphElement>(null);

  // ── 3. CODEWARP
  const warpSectionRef = useRef<HTMLDivElement>(null);
  const warpCanvasRef  = useRef<HTMLCanvasElement>(null);

  // ── 4. CODEEXPLODE
  // const explodeSectionRef = useRef<HTMLDivElement>(null); // No longer needed
  const explodeTextRef    = useRef<HTMLParagraphElement>(null);

  // ── Scale CSS variable (same pattern as WHO / WORKS) ───────────────────
  useEffect(() => {
    const calc = () => {
      const s = Math.min(1, window.innerWidth / CANVAS_W);
      if (innerRef.current) {
        innerRef.current.style.setProperty('--impact-scale', String(s));
      }
    };
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // 1. CODESTRETCH — white IMPACT title scaleY 3 → 1 while section is pinned
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const section = stretchSectionRef.current;
    const title   = impactWhiteRef.current;
    if (!section || !title) return;

    gsap.set(title, { scaleY: 3, transformOrigin: 'center center' });

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start:  'top top',
        end:    `+=${window.innerHeight * 2}`,
        pin:    true,
        scrub:  true,
        invalidateOnRefresh: true,
      },
    });
    tl.to(title, { scaleY: 1, ease: 'none' });

    return () => { tl.kill(); };
    // The return type is void, not Timeline
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // 2. CODECLIMB — words climb up through a mask as section scrolls in
  //    (exact CODECLIMB pattern: SplitText mask:words, yPercent 100→0)
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!text1Ref.current || !text2Ref.current || !climbSectionRef.current) return;

    const st1 = SplitText.create(text1Ref.current, { type: 'words', mask: 'words' });
    const st2 = SplitText.create(text2Ref.current, { type: 'words', mask: 'words' });

    gsap.set([...st1.words, ...st2.words], { yPercent: 100 });

    const overlapCount = 3;

    const getWordProgress = (
      progress: number,
      idx: number,
      total: number,
    ): number => {
      const tl    = 1 + overlapCount / total;
      const sc    = 1 / Math.min(tl, 1 + (total - 1) / total + overlapCount / total);
      const start = (idx / total) * sc;
      const end   = start + (overlapCount / total) * sc;
      if (progress <= start) return 0;
      if (progress >= end)   return 1;
      return (progress - start) / (end - start);
    };

    const trigger = ScrollTrigger.create({
      trigger: climbSectionRef.current,
      start:   'top bottom',
      end:     'bottom 20%',
      scrub:   1,
      onUpdate: (self) => {
        const p = self.progress;
        if (p <= 0.5) {
          const phase = p / 0.5;
          (st1.words as HTMLElement[]).forEach((word, i) =>
            gsap.set(word, { yPercent: 100 - getWordProgress(phase, i, st1.words.length) * 100 }),
          );
        } else {
          (st1.words as HTMLElement[]).forEach(word => gsap.set(word, { yPercent: 0 }));
          const phase = (p - 0.5) / 0.5;
          (st2.words as HTMLElement[]).forEach((word, i) =>
            gsap.set(word, { yPercent: 100 - getWordProgress(phase, i, st2.words.length) * 100 }),
          );
        }
      },
    });

    return () => {
      trigger.kill();
      st1.revert();
      st2.revert();
    };
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // 3. CODEWARP — Three.js horizontal slider, slow auto-scroll (no scroll control)
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas  = warpCanvasRef.current;
    const section = warpSectionRef.current;
    if (!canvas || !section) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(window.innerWidth, section.offsetHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const scene  = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);

    const camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / section.offsetHeight,
      0.1,
      100,
    );
    camera.position.z = 5;

    const slideWidth  = 3.0;
    const slideHeight = 1.5;
    const gap         = 0.1;
    const slideCount  = 14; // 2× 7 images for seamless loop
    const imagesCount = WARP_IMAGES.length;
    const totalWidth  = slideCount * (slideWidth + gap);
    const slideUnit   = slideWidth + gap;

    // Slow auto-scroll speed (units per frame at 60fps)
    const autoScrollSpeed = 0.005;

    const slides: THREE.Mesh[] = [];
    let currentPosition       = 0;
    const maxDistortion        = 0.3; // gentle warp always present

    const textureLoader = new THREE.TextureLoader();

    const createSlide = (index: number) => {
      const geometry = new THREE.PlaneGeometry(slideWidth, slideHeight, 32, 16);
      const material = new THREE.MeshBasicMaterial({ color: 0x222222, side: THREE.DoubleSide });
      const mesh     = new THREE.Mesh(geometry, material);
      mesh.userData  = {
        originalVertices: [...geometry.attributes.position.array],
        index,
      };

      const imagePath = `/${WARP_IMAGES[index % imagesCount]}.svg`;
      textureLoader.load(
        imagePath,
        (texture) => {
          texture.colorSpace = THREE.SRGBColorSpace;
          (material as THREE.MeshBasicMaterial).map = texture;
          (material as THREE.MeshBasicMaterial).color.set(0xffffff);
          material.needsUpdate = true;
          const imgAspect   = texture.image.width / texture.image.height;
          const slideAspect = slideWidth / slideHeight;
          if (imgAspect > slideAspect) mesh.scale.y = slideAspect / imgAspect;
          else mesh.scale.x = imgAspect / slideAspect;
        },
        undefined,
        (err) => console.warn(`CODEWARP: could not load ${imagePath}`, err),
      );

      scene.add(mesh);
      slides.push(mesh);
    };

    for (let i = 0; i < slideCount; i++) createSlide(i);

    // Centre slides initially
    slides.forEach((slide, i) => {
      slide.position.x = i * slideUnit - (totalWidth / 2);
    });

    const updateCurve = (mesh: THREE.Mesh, worldPosX: number, distortion: number) => {
      const distortionRadius = 2.0;
      const posAttr          = mesh.geometry.attributes.position;
      const orig: number[]   = mesh.userData.originalVertices;
      for (let i = 0; i < posAttr.count; i++) {
        const x    = orig[i * 3];
        const y    = orig[i * 3 + 1];
        const vx   = worldPosX + x;
        const dist = Math.sqrt(vx * vx + y * y);
        const strength = Math.max(0, 1 - dist / distortionRadius);
        const curveZ   = Math.pow(Math.sin((strength * Math.PI) / 2), 1.5) * distortion;
        posAttr.setZ(i, curveZ);
      }
      posAttr.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
    };

    let rafId: number;
    const animate = () => {
      rafId = requestAnimationFrame(animate);

      // Auto-advance position slowly
      currentPosition += autoScrollSpeed;

      slides.forEach((slide, i) => {
        let posX = i * slideUnit - currentPosition;
        // Wrap into range [-totalWidth/2, totalWidth/2]
        posX = ((posX % totalWidth) + totalWidth) % totalWidth;
        if (posX > totalWidth / 2) posX -= totalWidth;
        slide.position.x = posX;
        updateCurve(slide, posX, maxDistortion);
      });

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      const w = window.innerWidth;
      const h = section.offsetHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  // ─────────────────────────────────────────────────────────────────────────
  // 4. CODEEXPLODE — follows original script.js exactly:
  //    - Text starts white (visible on dark bg)
  //    - Only the word 'decode' turns red (phase 1); all highlight words
  //      then revert to white before exploding (phase 2)
  //    - Chars are position:absolute inside the sticky section container
  //    - Physics floor is at window.innerHeight+5 (viewport bottom)
  // ─────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    // Only animate the "decode" word to red, and use GSAP SplitText outward bleed for the text.
    const explodeEl = explodeTextRef.current;
    if (!explodeEl) return;

    // SplitText outward bleed effect
    const split = SplitText.create(explodeEl, { type: 'words' });
    const words = split.words as HTMLElement[];

    // Set all words to white, except 'decode' which will animate to red
    gsap.set(words, { color: '#ffffff' });
    const decodeWord = words.find(w => w.textContent?.toLowerCase() === 'decode');
    if (decodeWord) {
      gsap.to(decodeWord, { color: '#EB4330', duration: 0.2, delay: 0.1 });
    }

    // Outward bleed animation
    gsap.from(words, {
      opacity: 0,
      scale: 0,
      filter: 'blur(4px)',
      stagger: { each: 0.03, from: 'center' },
      duration: 0.5,
      ease: 'power2.out',
    });

    return () => {
      split.revert();
    };
  }, []);

  return (
    <section id="contact" className="impact-section" ref={sectionRef}>
      <div className="impact-inner" ref={innerRef}>

      {/* ── 1. CODESTRETCH: IMPACT title centered, scaleY 3→1 while pinned ── */}
      <div className="impact-stretch-section" ref={stretchSectionRef}>
        <p className="impact-title" ref={impactWhiteRef}>IMPACT</p>
      </div>

      {/* ── 2. CODECLIMB: two text boxes, 100px below IMPACT title ── */}
      <div className="impact-climb-section" ref={climbSectionRef}>
        <p ref={text1Ref} className="impact-climb-text">
          {`Johnston's illusionistic murals have helped expand the perceived role of typography in contemporary art and design, inspiring other practitioners to treat letterforms as central elements of public art rather than purely functional signage.`}
        </p>
        <p ref={text2Ref} className="impact-climb-text">
          {`His work also reinforces the cultural value of hand-rendered precision in an era dominated by digital shortcuts. His murals require extensive sketch planning and manual execution, highlighting craftsmanship and patience.`}
        </p>
      </div>

      {/* ── 3. CODEWARP: horizontal image slider (auto-scroll) ── */}
      <div className="impact-warp-section" ref={warpSectionRef}>
        <canvas ref={warpCanvasRef} className="impact-warp-canvas" />
      </div>

      {/* ── 4. CODEEXPLODE: outward bleed text only, no physics ── */}
      <div className="impact-explode-section">
        <div className="impact-explode-text-wrap">
          <p ref={explodeTextRef} className="impact-long-text" style={{ paddingBottom: '0px', textAlign: 'center', fontSize: '30px', lineHeight: 1.9 }}>
            {`His work challenges "traditional notions of legibility and readability," using text as a visual element in its own right and inviting viewers to decode complex compositions over time. By operating in this hybrid territory, Johnston encourages designers and street artists alike to rethink the boundaries between lettering, branding, and fine art.`}
          </p>
        </div>
        <div className="impact-explode-images">
          <div className="impact-image impact-image-left">
            <img src="/heartgold 1.svg" alt="Heart of Gold mural" />
          </div>
          <div className="impact-image impact-image-right">
            <img src="/protect.svg" alt="Protect What You Love mural" />
          </div>
        </div>
      </div>

      {/* ── 5. Long text (no scroll animation) + back to top ── */}
      <div className="impact-long-section">
        <p className="impact-long-text">
          {`His murals extend this impact into public space, influencing how brands, cities, and cultural organizations use typography to shape identity and community narratives. Works like Protect What You Love (for PangeaSeed's Sea Walls in Hawaii) and Heart of Gold in Sudbury show how bold, site-specific lettering can communicate powerful messages, foster local pride, and transform walls into shared cultural symbols. Through openly sharing his process—from sketch to large-scale mural—Johnston also provides a practical roadmap for designers moving from digital typography into muralism, expanding both the creative and professional scope of the field.`}
        </p>
        <a href="#hero" className="impact-back-to-top">back to top</a>
      </div>

      </div>
    </section>
  );
}
