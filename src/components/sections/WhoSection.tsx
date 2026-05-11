import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { TextPlugin } from 'gsap/TextPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './WhoSection.css';

gsap.registerPlugin(TextPlugin, ScrollTrigger);

/*
  CANVAS dimensions — all absolute positions inside .who-inner are in
  these units. The CSS transform: scale() collapses them to fit the
  viewport, so every element scales as one unit.
*/
const CANVAS_W = 1440;
const CANVAS_H = 2000;

export function WhoSection() {
  const sectionRef  = useRef<HTMLDivElement>(null);
  const innerRef    = useRef<HTMLDivElement>(null);
  const wRef        = useRef<HTMLParagraphElement>(null);
  const hRef        = useRef<HTMLParagraphElement>(null);
  const oRef        = useRef<HTMLParagraphElement>(null);
  const text1Ref    = useRef<HTMLDivElement>(null);
  const text2Ref    = useRef<HTMLDivElement>(null);

  /* ── Scale inner canvas to viewport width ── */
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const calc = () => {
      const vw = window.innerWidth;
      const s  = Math.min(1, vw / CANVAS_W);
      setScale(s);
      /* section height must match scaled canvas height so page flow is correct */
      if (sectionRef.current) {
        sectionRef.current.style.height = `${CANVAS_H * s}px`;
      }
    };
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);

  /* Apply scale via CSS custom property on the inner div */
  useEffect(() => {
    if (innerRef.current) {
      innerRef.current.style.setProperty('--who-scale', String(scale));
    }
  }, [scale]);

  /* ── GSAP animations — trigger when section enters viewport ── */
  useEffect(() => {
    const ctx = gsap.context(() => {

      /* ── Shared ScrollTrigger config ── */
      const st = {
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 80%',
          once: true,
        },
      };

      /*
        Decode + Bounce for W, H, O  (both at the same time as requested).
        Start characters are "01" binary look, then decode to the real letter.
      */
      const letters = [
        { ref: wRef, final: 'W' },
        { ref: hRef, final: 'H' },
        { ref: oRef, final: 'O' },
      ];

      letters.forEach(({ ref, final }) => {
        if (!ref.current) return;
        const el = ref.current;

        /* Start on '0' — single char, same width as the final letter */
        el.textContent = '0';

        /* Bounce-in (fires on scroll trigger) */
        gsap.from(el, {
          y: -100,
          opacity: 0,
          duration: 1,
          ease: 'bounce.out',
          ...st,
        });

        /* TextPlugin decode — exactly as specified: chars '01', speed 0.3 */
        gsap.to(el, {
          text: { value: final, chars: '01', speed: 0.3 } as any,
          duration: 2.5,
          ease: 'none',
          ...st,
        });
      });

      /*
        After the W bounces in it tilts right (rotate 0 → 90deg) then falls to
        ~15 degrees — stopping before it overlaps the relax image.
        The relax image sits at left: 964px; W is at left: ~650px with width ~350px,
        so right edge ≈ 1000px — 15° tilt is safe (Figma shows ~15°).
      */
      gsap.to(wRef.current, {
        rotation: 15,
        duration: 0.7,
        ease: 'power2.out',
        delay: 1.0,          /* wait for bounce to land first */
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 80%',
          once: true,
        },
      });

      /* Bounce-in for text blocks */
      [text1Ref, text2Ref].forEach((ref) => {
        if (!ref.current) return;
        gsap.from(ref.current, {
          y: -60,
          opacity: 0,
          duration: 0.8,
          ease: 'bounce.out',
          ...st,
        });
      });

    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section className="who-section" ref={sectionRef} id="who">

      <div className="who-inner" ref={innerRef}>

        {/* ── Images ── */}
        <div className="who-img-relax">
          <img src="/relax.svg" alt="Relax mural" />
        </div>

        <div className="who-img-ben">
          <img src="/ben.svg" alt="Ben Johnston mural" />
        </div>

        <div className="who-img-heartgold">
          <img src="/heartgold.svg" alt="Heartgold mural" />
        </div>

        {/* ── WHO Letters ── */}
        <p className="who-letter who-letter-w" ref={wRef}>01001010</p>
        <p className="who-letter who-letter-h" ref={hRef}>01001010</p>
        <p className="who-letter who-letter-o" ref={oRef}>01001010</p>

        {/* ── Text blocks ── */}
        <div className="who-text-1" ref={text1Ref}>
          Ben Johnston is known for his immersive, illusionistic murals and
          hand-rendered compositions that blur the boundaries between typography,
          architecture, and fine art.
        </div>

        <div className="who-text-2" ref={text2Ref}>
          His practice centers a distinctive visual language characterized by
          hyper-detailed line work, black-and-white contrast, and dimensional
          lettering that interact with architectural space by appearing to peel,
          fold, or protrude from walls; forcing viewers to experience typography
          as spatial rather than flat.
        </div>

      </div>
    </section>
  );
}
