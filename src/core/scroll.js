export function createLenisBridge(Lenis, gsap, ScrollTrigger) {
  const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, anchors: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}
