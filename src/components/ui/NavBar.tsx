import { useEffect, useRef } from 'react';
import { lenisRef } from '../../utils/lenisRef';
import './NavBar.css';

/*
  NavBar — sticky, hidden over the hero section.
  Becomes visible once the user scrolls past the hero (first 100vh).
*/
export function NavBar() {
  const navRef    = useRef<HTMLElement>(null);
  const heroHeight = useRef(0);

  useEffect(() => {
    /* Hero section is the first 100vh — store its height once */
    heroHeight.current = window.innerHeight;
    const onResize = () => { heroHeight.current = window.innerHeight; };
    window.addEventListener('resize', onResize);

    const lenis = lenisRef.current;
    if (!lenis) return () => window.removeEventListener('resize', onResize);

    const onScroll = ({ scroll }: { scroll: number }) => {
      if (!navRef.current) return;
      if (scroll > heroHeight.current * 0.85) {
        navRef.current.classList.add('visible');
      } else {
        navRef.current.classList.remove('visible');
      }
    };

    lenis.on('scroll', onScroll);
    return () => {
      lenis.off('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <nav className="navbar" ref={navRef}>
      <a className="navbar-logo" href="#hero">BEN JOHNSTON</a>
      <ul className="navbar-links">
        <li><a href="#who">WHO?</a></li>
        <li><a href="#work">WORKS</a></li>
        <li><a href="#contact">IMPACT</a></li>
      </ul>
    </nav>
  );
}
