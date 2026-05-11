import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { lenisRef } from './utils/lenisRef';
import { NavBar } from './components/ui/NavBar';
import { HeroSection } from './components/sections/HeroSection';
import { WhoSection } from './components/sections/WhoSection';
import { WorksSection } from './components/sections/WorksSection';
import { ImpactSection } from './components/sections/ImpactSection';

gsap.registerPlugin(ScrollTrigger);

const lenis = new Lenis({
  duration: 1.2,
  easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
});
lenisRef.current = lenis;

lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time: number) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

export default function App() {
  return (
    <>
      <NavBar />
      <main>
        <div id="hero">
          <HeroSection />
        </div>
        <WhoSection />
        <WorksSection />
        <ImpactSection />
      </main>
    </>
  );
}

