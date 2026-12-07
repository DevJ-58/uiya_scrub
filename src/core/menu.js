/* Menu plein écran : liste des chapitres + aperçu de l'image du chapitre survolé.
   Il s'ouvre en cercle depuis le bouton ; Échap ferme ; le focus reste piégé dedans. */
export function createMenu({ gsap, chapters, goTo, lenis, RM }) {
  const menu = document.querySelector('#menu');
  const button = document.querySelector('.burger');
  const list = menu.querySelector('.menu__list');
  const frameImg = menu.querySelector('.menu__frame img');
  const backImg = menu.querySelector('.menu__backdrop img');
  const pnum = menu.querySelector('.menu__pnum'), pname = menu.querySelector('.menu__pname');
  const story = document.querySelector('.stage');
  list.innerHTML = chapters.map((c, i) =>
    `<a href="#${c.id}" class="menu__link" data-i="${i}"><span class="menu__num">${String(i + 1).padStart(2, '0')}</span><span class="menu__name">${c.title}</span></a>`).join('');
  const links = [...list.querySelectorAll('a')];
  let open = false, prevFocus = null, shown = -1;

  // précharge les aperçus pour un survol sans délai
  chapters.forEach((c) => { const i = new Image(); i.src = c.poster; });

  const preview = (i) => {
    if (i === shown) return;
    shown = i;
    const c = chapters[i];
    links.forEach((a, k) => a.classList.toggle('is-on', k === i));
    pnum.textContent = String(i + 1).padStart(2, '0');
    pname.textContent = c.title;
    if (RM) { frameImg.src = backImg.src = c.poster; return; }
    gsap.timeline()
      .to([frameImg, backImg], { autoAlpha: 0, duration: 0.15, ease: 'power1.in' })
      .add(() => { frameImg.src = backImg.src = c.poster; })
      .fromTo(frameImg, { scale: 1.12 }, { scale: 1, autoAlpha: 1, duration: 0.7, ease: 'expo.out' })
      .to(backImg, { autoAlpha: 1, duration: 0.5 }, '<');
  };
  links.forEach((a, i) => { a.addEventListener('pointerenter', () => preview(i)); a.addEventListener('focus', () => preview(i)); });

  const origin = () => {
    const r = button.getBoundingClientRect();
    return `${r.left + r.width / 2}px ${r.top + r.height / 2}px`;
  };

  const show = (current) => {
    open = true; prevFocus = document.activeElement;
    menu.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    button.setAttribute('aria-label', 'Fermer le menu');
    document.body.classList.add('menu-open');
    story.inert = true; lenis?.stop();
    shown = -1; preview(current);
    gsap.killTweensOf(menu);
    if (RM) gsap.set(menu, { autoAlpha: 1, clipPath: 'none' });
    else gsap.timeline()
      .fromTo(menu, { clipPath: `circle(0% at ${origin()})`, autoAlpha: 1 }, { clipPath: `circle(150% at ${origin()})`, duration: 1, ease: 'expo.inOut' })
      .fromTo(links.map((a) => a.querySelector('.menu__name')), { yPercent: 110 }, { yPercent: 0, duration: 0.9, stagger: 0.035, ease: 'expo.out' }, 0.35)
      .fromTo(menu.querySelector('.menu__preview'), { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: 1, ease: 'expo.out' }, 0.45)
      .fromTo(menu.querySelector('.menu__foot'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'expo.out' }, 0.6);
    links[current]?.focus({ preventScroll: true });
  };
  const hide = (after) => {
    if (!open) return;
    open = false;
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', 'Ouvrir le menu');
    document.body.classList.remove('menu-open');
    story.inert = false; lenis?.start();
    const done = () => { menu.hidden = true; after ? after() : prevFocus?.focus({ preventScroll: true }); };
    if (RM) { gsap.set(menu, { autoAlpha: 0 }); done(); }
    else gsap.to(menu, { clipPath: `circle(0% at ${origin()})`, duration: 0.75, ease: 'expo.inOut', onComplete: done });
  };

  let current = () => 0;
  button.addEventListener('click', () => (open ? hide() : show(current())));
  menu.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    hide(() => goTo(a.getAttribute('href')));
  });
  document.addEventListener('keydown', (e) => {
    if (!open) return;
    if (e.key === 'Escape') hide();
    if (e.key === 'Tab') {
      const f = [button, ...menu.querySelectorAll('a')];
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  return { setCurrent: (fn) => (current = fn) };
}
