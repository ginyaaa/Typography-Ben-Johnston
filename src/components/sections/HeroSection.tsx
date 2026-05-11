import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { lenisRef } from '../../utils/lenisRef';
import './HeroSection.css';

/*
  Text lag speeds — mirrors the data-speed values on .text-container p
  elements in lag.html. Layer 0 (speed=1) is the solid-white foreground;
  layers 1-6 are transparent outlines that trail behind on scroll.
*/
const TEXT_SPEEDS = [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7];

/*
  Image container speeds — mirrors the data-speed values on .image_cont
  divs in lag.html:  data-speed="1" | data-speed="1.7" | data-speed="1.5"
  Speed > 1 → element scrolls faster (moves up sooner).
  Speed < 1 → element scrolls slower (lags behind).
  Formula applied per Lenis tick: translateY = scroll × (1 − speed)
*/
const IMG_SPEEDS = [1, 1.7, 1.5];

const IMAGES = [
  { src: '/red.svg',   alt: 'Red mural'   },
  { src: '/rise.svg',  alt: 'Rise mural'  },
  { src: '/dream.svg', alt: 'Dream mural' },
];

export function HeroSection() {
  const textLayersRef = useRef<(HTMLParagraphElement | null)[]>([]);
  const imgContRefs  = useRef<(HTMLDivElement   | null)[]>([]);
  const imgInnerRefs = useRef<(HTMLImageElement  | null)[]>([]);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;

    /*
      Single Lenis scroll handler drives ALL three effects simultaneously,
      exactly as the ScrollSmoother effects callback would in lag.js.
    */
    const onScroll = ({ scroll }: { scroll: number }) => {
      /* ── 1. Text lag (mirrors data-speed on .text-container p) ── */
      textLayersRef.current.forEach((layer, i) => {
        if (!layer) return;
        // y = scroll × (1 − speed)
        // speed < 1 → positive y → layer falls behind (lags)
        gsap.set(layer, { y: scroll * (1 - TEXT_SPEEDS[i]) });
      });

      /* ── 2. Image container speed (mirrors data-speed on .image_cont) ── */
      imgContRefs.current.forEach((container, i) => {
        if (!container) return;
        // speed > 1 → negative y → container races ahead
        gsap.set(container, { y: scroll * (1 - IMG_SPEEDS[i]) });
      });

      /* ── 3. Inner image parallax (mirrors data-speed="auto" on img) ── */
      // The img is height:150% inside overflow:hidden container.
      // Shift it from 0% → -33.33% (uses up the extra 50/150 height)
      // as the container travels through the viewport.
      imgInnerRefs.current.forEach((img, i) => {
        if (!img) return;
        const container = imgContRefs.current[i];
        if (!container) return;
        const rect = container.getBoundingClientRect();
        const vh   = window.innerHeight;
        // 0 when container bottom enters viewport, 1 when container top exits
        const raw     = (vh - rect.top) / (vh + rect.height);
        const clamped = Math.max(0, Math.min(1, raw));
        gsap.set(img, { yPercent: clamped * -33.33 });
      });
    };

    lenis.on('scroll', onScroll);
    return () => {
      lenis.off('scroll', onScroll);
    };
  }, []);

  return (
    /*
      Structure mirrors lag.html exactly (heading + image-grid only).
      CSS classes are defined in HeroSection.css, adapted verbatim from lag.css.
    */
    <section className="hero-section">

      {/* ── Heading — lag text (replaces .heading > .text-container in lag.html) ── */}
      <div className="hero-heading" aria-hidden="true">
        <div className="hero-text-container">
          {TEXT_SPEEDS.map((_, i) => (
            <p
              key={i}
              ref={el => { textLayersRef.current[i] = el; }}
            >
              BEN JOHNSTON
            </p>
          ))}
        </div>
      </div>

      {/* ── Image grid (replaces section.image-grid in lag.html) ── */}
      <section className="hero-image-grid">
        {IMAGES.map(({ src, alt }, i) => (
          <div
            key={i}
            className="image_cont"
            ref={el => { imgContRefs.current[i] = el as HTMLDivElement; }}
          >
            <img
              src={src}
              alt={alt}
              ref={el => { imgInnerRefs.current[i] = el; }}
            />
          </div>
        ))}
      </section>

    </section>
  );
}
