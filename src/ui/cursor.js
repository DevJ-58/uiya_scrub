export function initCursor(gsap) {
  const cursor = document.querySelector('#cur');
  if (!cursor || matchMedia('(pointer:coarse)').matches) return;
  let x = 0, y = 0;
  const quickX = gsap.quickTo(cursor, 'x', { duration: 0.18, ease: 'power3' });
  const quickY = gsap.quickTo(cursor, 'y', { duration: 0.18, ease: 'power3' });
  cursor.style.opacity = '1';
  addEventListener('pointermove', (event) => {
    x = event.clientX;
    y = event.clientY;
  });
  gsap.ticker.add(() => {
    quickX(x);
    quickY(y);
  });
  document.addEventListener('pointerover', (event) => cursor.classList.toggle('on', !!event.target.closest('a,button')));
}
