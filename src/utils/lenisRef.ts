import type Lenis from 'lenis';

/** Module-level singleton so NavBar and other components can call lenis.scrollTo() */
export const lenisRef: { current: Lenis | null } = { current: null };
