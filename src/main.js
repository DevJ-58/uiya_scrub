import './style.css';
import '@fontsource-variable/archivo/wdth.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { loadManifest, load, prioritize } from './core/frames.js';
import { Stage, G } from './core/stage.js';
import { createMenu } from './core/menu.js';

gsap.registerPlugin(ScrollTrigger, SplitText);
// la barre d'adresse mobile ne doit pas recalculer les déclencheurs en plein défilement
ScrollTrigger.config({ ignoreMobileResize: true });
const TOUCH = matchMedia('(pointer: coarse)').matches;
if (import.meta.env.DEV) Object.assign(window, { gsap, ScrollTrigger });
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ============ Le récit ============
   Une seule timeline, scrubée sur toute la piste. Unité de temps = 1 vh de défilement.
   Chaque chapitre a une durée `len` ; entre deux chapitres, une transition de durée T
   pendant laquelle le sortant et l'entrant se chevauchent. */
const T = 120;
const CHAPTERS = [
  { id: 'hero', title: 'Arrivée', poster: '/seq/hero/0017.webp', len: 190, seq: 'hero', mode: 'rise', opts: { horizon: 268 } },
  { id: 'manifeste', title: 'Manifeste', poster: '/seq/cloture/0038.webp', len: 170 },
  { id: 'chiffres', title: 'En chiffres', poster: '/seq/campus/0030.webp', len: 190 },
  { id: 'campus', title: 'Le campus', poster: '/seq/campus/0045.webp', len: 260, seq: 'campus', mode: 'win' },
  { id: 'apprendre', title: 'Apprendre', poster: '/seq/apprendre/0046.webp', len: 200, seq: 'apprendre', mode: 'win' },
  { id: 'amphis', title: 'Amphithéâtres', poster: '/seq/amphis/0072.webp', len: 380, seq: 'amphis', mode: 'knock' },
  { id: 'biblio', title: 'Bibliothèque', poster: '/seq/biblio/0060.webp', len: 220, seq: 'biblio', mode: 'win' },
  { id: 'filieres', title: 'Nouvelles filières', poster: '/seq/apprendre/0080.webp', len: 260 },
  { id: 'vie', title: 'Vie de campus', poster: '/seq/vie/0075.webp', len: 230, seq: 'vie', mode: 'win' },
  { id: 'cite', title: 'Cité universitaire', poster: '/seq/cite/0020.webp', len: 360, seq: 'cite', mode: 'win' },
  { id: 'fin', title: 'Rejoindre l’UIYA', poster: '/seq/cloture/0020.webp', len: 220, seq: 'cloture', mode: 'rise', opts: { horizon: 272 } }
];
let t = 0;
for (const c of CHAPTERS) { c.a = t; c.b = t + c.len; t = c.b + T; }
const TOTAL = CHAPTERS.at(-1).b;
const CH = Object.fromEntries(CHAPTERS.map((c) => [c.id, c]));

/* Géométries du cadre [écran large, écran vertical] */
const GEO = {
  full: [{ x: 0, y: 0, w: 1, h: 1 }],
  line: [{ x: 0.06, y: 0.5, w: 0.88, h: 0 }],
  point: [{ x: 0.5, y: 0.5, w: 0, h: 0 }],
  arch: [{ x: 0.42, y: 0.14, w: 0.16, h: 0.72 }, { x: 0.28, y: 0.2, w: 0.44, h: 0.52 }],
  right: [{ x: 0.5, y: 0.12, w: 0.44, h: 0.76 }, { x: 0.06, y: 0.46, w: 0.88, h: 0.44 }],
  left: [{ x: 0.06, y: 0.12, w: 0.44, h: 0.76 }, { x: 0.06, y: 0.12, w: 0.88, h: 0.4 }],
  leftShut: [{ x: 0.06, y: 0.12, w: 0, h: 0.76 }, { x: 0.06, y: 0.12, w: 0, h: 0.4 }],
  portrait: [{ x: 0.6, y: 0.14, w: 0.3, h: 0.6 }, { x: 0.2, y: 0.14, w: 0.6, h: 0.44 }],
  offRight: [{ x: 1.02, y: 0.14, w: 0, h: 0.6 }, { x: 1.02, y: 0.14, w: 0, h: 0.44 }]
};

/* ============ Démarrage ============ */
const stage = new Stage($('.stage__media'));
const M = {}; // état animé de chaque vidéo
let lenis = null, introDone = false;

(async function init() {
  const pc = $('.load__pc');
  await loadManifest();
  const hero = load('hero', { first: true, onFrame: () => { pc.textContent = Math.round((hero.ready / hero.n) * 100); stage.dirty = true; } });
  for (const c of CHAPTERS) if (c.seq) {
    const seq = load(c.seq);
    const prev = seq.onFrame;
    seq.onFrame = () => { prev?.(); stage.dirty = true; };
    M[c.id] = { f: 0, z: 1, a: 0, m: 0, intro: 0, zp: 0, under: 0 };
    stage.add({ seq, mode: c.mode, s: M[c.id], opts: c.opts });
  }
  await Promise.all([hero.done, document.fonts.load('800 100px "Archivo Variable"'), document.fonts.ready]);
  pc.textContent = '100';

  /* texte découpé en mots (après les polices, pour des mesures justes) */
  $$('[data-split]').forEach((el) => {
    el._w = SplitText.create(el, el.dataset.split === 'plain' ? { type: 'words', wordsClass: 'w' } : { type: 'words', mask: 'words', wordsClass: 'w' }).words;
  });

  /* piste + ancres (menu, liens du pied de page) */
  const track = $('#track');
  track.style.height = `${TOTAL + 100}vh`;
  track.innerHTML = CHAPTERS.map((c) => `<i class="anchor" id="${c.id}" style="top:${c.a}vh"></i>`).join('');

  /* la timeline maître, reconstruite si l'écran passe de large à vertical */
  const mm = gsap.matchMedia();
  mm.add({ tall: '(max-aspect-ratio: 1/1)', wide: '(min-aspect-ratio: 1/1)' }, (ctx) => build(ctx.conditions.tall));

  /* défilement doux : c'est lui qui rend le scrub fluide */
  if (!RM) {
    lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.85, touchMultiplier: 1.3 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const goTo = (hash) => {
    const el = $(hash);
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { duration: 2.4, easing: (x) => 1 - Math.pow(1 - x, 4) });
    else el.scrollIntoView();
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.closest('#menu')) return;
    e.preventDefault();
    goTo(a.getAttribute('href'));
  });
  createMenu({ gsap, chapters: CHAPTERS, goTo, lenis, RM }).setCurrent(() => Math.max(0, hudIdx));

  /* parallaxe : la souris fait bouger la scène en profondeur (écrans à pointeur précis seulement) */
  if (!RM && matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', (e) => stage.pointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1));
    document.documentElement.addEventListener('pointerleave', () => stage.pointer(0, 0));
  }
  gsap.ticker.add((time, dt) => {
    stage.tick(Math.min(dt, 64) / 1000, RM ? 0 : lenis?.velocity || 0);
    stage.draw();
  });
  let rz;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => stage.resize() && stage.draw(), 60); });

  /* l'ouverture, seul moment joué au temps */
  const intro = gsap.timeline({ defaults: { ease: 'expo.inOut' }, onComplete: () => (introDone = true) });
  intro.to('.load__word span', { yPercent: -110, stagger: 0.05, duration: 0.8 }, 0.1)
    .to('#load', { yPercent: -100, duration: 1.1 }, 0.35)
    .set('#load', { display: 'none' });
  if (!RM) {
    intro.fromTo(M.hero, { intro: 0 }, { intro: 0.34, duration: 2.2, ease: 'expo.out', onUpdate: () => (stage.dirty = true) }, 0.7)
      .from($('.hero__title')._w, { yPercent: 110, stagger: 0.05, duration: 1.2, ease: 'expo.out' }, 0.9)
      .from('.hero__lede, .hero__cue', { autoAlpha: 0, y: 20, duration: 1, ease: 'expo.out' }, 1.3);
  } else M.hero.intro = 1;
  ScrollTrigger.refresh();
})();

/* ============ Construction de la timeline ============ */
function build(tall) {
  const geo = (k, extra) => ({ ...(GEO[k][tall ? 1 : 0] || GEO[k][0]), ...extra });
  const dirty = () => (stage.dirty = true);

  // remise à zéro des états (utile quand l'orientation change)
  Object.assign(G, geo('full'), { r: 0, pill: 0, lock: 1 });
  for (const id in M) Object.assign(M[id], { f: 0, z: 1, a: 0, m: 0, zp: 0, under: 0 });
  M.hero.a = 1;
  if (introDone || RM) M.hero.intro = RM ? 1 : 0.34;
  const layers = $$('.layer');
  gsap.set(layers, { autoAlpha: 0 });
  gsap.set('.layer--hero', { autoAlpha: 1 });
  gsap.set('.stage__shade', { opacity: 0 });

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    onUpdate: dirty,
    scrollTrigger: {
      trigger: '#track', start: 'top top', end: 'bottom bottom', // au doigt, le défilement natif arrive par à-coups : un léger lissage (0,6 s) rend le récit continu
      scrub: TOUCH ? 0.6 : true, invalidateOnRefresh: true,
      onUpdate: (st) => hud(st.progress * TOTAL)
    }
  });
  tl.to({}, { duration: TOTAL }, 0);

  /* --- outils --- */
  const L = (id) => $(`.layer--${id}`);
  const frame = (k, at, dur, ease = 'power3.inOut', extra) => tl.to(G, { ...geo(k), ...extra, duration: dur, ease }, at);
  const media = (id, vars, at, dur, ease = 'none') => tl.to(M[id], { ...vars, duration: dur, ease }, at);
  const show = (id, at) => tl.set(L(id), { autoAlpha: 1 }, at);
  const hide = (id, at) => tl.set(L(id), { autoAlpha: 0 }, at);
  // mots qui montent dans leur masque / qui en sortent par le haut
  const wordsIn = (el, at, dur) => { const w = el._w; gsap.set(w, { yPercent: 115 }); tl.to(w, { yPercent: 0, ease: 'power3.out', stagger: (dur * 0.45) / w.length, duration: dur * 0.55 }, at); };
  const wordsOut = (el, at, dur) => { const w = el._w; tl.to(w, { yPercent: -115, ease: 'power2.in', stagger: (dur * 0.3) / w.length, duration: dur * 0.7 }, at); };
  const fadeIn = (els, at, dur, from = { y: 30 }, stagger = 0) => { gsap.set(els, { autoAlpha: 0, ...from }); tl.to(els, { autoAlpha: 1, x: 0, y: 0, ease: 'power2.out', duration: dur, stagger }, at); };
  const fadeOut = (els, at, dur, to = { y: -30 }, stagger = 0) => tl.to(els, { autoAlpha: 0, ...to, ease: 'power2.in', duration: dur, stagger }, at);
  const shade = (v, at, dur) => tl.to('.stage__shade', { opacity: v, duration: dur, ease: 'power1.inOut' }, at);
  // la vidéo défile du début de la transition d'entrée à la fin de la transition de sortie
  const play = (id, fEnd = 1) => { const c = CH[id]; media(id, { f: fEnd }, Math.max(0, c.a - T), Math.min(TOTAL, c.b + T) - Math.max(0, c.a - T)); };

  /* 01 · ARRIVÉE — le mot se lève, puis l'image se ferme comme une paupière sur l'horizon */
  { const c = CH.hero, l = c.len;
    play('hero');
    media('hero', { z: 1.08 }, 0, c.b);
    media('hero', { m: 1 }, l * 0.03, l * 0.55, 'power1.inOut');
    fadeOut('.hero__cue', 0, l * 0.06, { y: 0 });
    fadeOut('.hero__copy', l * 0.06, l * 0.18, { y: -50 });
    frame('line', c.b, T * 0.9, 'power3.inOut');
    media('hero', { z: 1.32 }, c.b, T, 'power1.in');
    hide('hero', c.b + T * 0.9);
    tl.set(M.hero, { a: 0 }, c.b + T);
  }

  /* 02 · MANIFESTE — le texte sort de la ligne d'horizon, les mots s'allument au fil du scroll */
  { const c = CH.manifeste, el = $('.manifeste__text');
    show('manifeste', c.a - T * 0.5);
    fadeIn(el, c.a - T * 0.45, T * 0.5, { y: 60, scaleY: 0.92 });
    gsap.set(el._w, { opacity: 0.14 });
    tl.to(el._w, { opacity: 1, stagger: (c.len * 0.8) / el._w.length, duration: c.len * 0.08 }, c.a);
    fadeOut(el, c.b, T * 0.5, { y: -80 });
    hide('manifeste', c.b + T * 0.55);
  }

  /* 03 · EN CHIFFRES — une phrase où le nombre compte, une ligne 2018 → 2026 */
  { const c = CH.chiffres, el = $('.chiffres__text'), o = { v: 300 };
    // on écrit dans le mot découpé (pas dans le span), sinon le nombre sort du découpage et ne s'anime plus
    const n = $('[data-count] .w') || $('.chiffres__n .w') || $('[data-count]');
    show('chiffres', c.a - T * 0.5);
    wordsIn(el, c.a - T * 0.45, T * 0.55);
    fadeIn('.years', c.a - T * 0.2, T * 0.3, { y: 20 });
    tl.to(o, { v: 2000, duration: c.len * 0.7, onUpdate: () => (n.textContent = (Math.round(o.v / 10) * 10).toLocaleString('fr-FR')) }, c.a + c.len * 0.05);
    tl.fromTo('.years__line b', { scaleX: 0 }, { scaleX: 1, duration: c.len * 0.7 }, c.a + c.len * 0.05);
    tl.fromTo('.years__b', { opacity: 0.3 }, { opacity: 1, duration: c.len * 0.05 }, c.a + c.len * 0.7);
    wordsOut(el, c.b, T * 0.45);
    fadeOut('.years', c.b, T * 0.35, { scaleX: 0.2 });
    hide('chiffres', c.b + T * 0.5);
  }

  /* 04 · LE CAMPUS — un point s'ouvre en arche (une porte), puis l'arche devient le plein écran */
  { const c = CH.campus, l = c.len, s = c.a - T * 0.55;
    tl.set(G, { ...geo('point'), pill: 1, lock: 1 }, s);
    tl.set(M.campus, { a: 1, z: 1.3 }, s);
    play('campus');
    frame('arch', s, T * 0.55, 'power3.out');
    media('campus', { z: 1 }, s, T * 0.55 + l * 0.5, 'power1.out');
    frame('full', c.a + l * 0.04, l * 0.44, 'power2.inOut', { pill: 0 });
    shade(1, c.a + l * 0.32, l * 0.16);
    show('campus', c.a + l * 0.4);
    wordsIn($('.layer--campus .t-xl'), c.a + l * 0.42, l * 0.18);
    fadeIn('.layer--campus .body', c.a + l * 0.56, l * 0.1);
    wordsOut($('.layer--campus .t-xl'), c.b, T * 0.45);
    fadeOut('.layer--campus .body', c.b, T * 0.3);
    shade(0, c.b, T * 0.5);
    hide('campus', c.b + T * 0.5);
    tl.set(M.campus, { a: 0 }, c.b + T);
  }

  /* 05 · APPRENDRE — le cadre glisse en fenêtre à droite ; la salle informatique y apparaît en fondu */
  { const c = CH.apprendre, s = c.a - T;
    frame('right', s, T, 'power3.inOut', { r: 18, lock: 0 });
    tl.set(M.apprendre, { z: 1.22 }, s);
    media('apprendre', { a: 1 }, s + T * 0.15, T * 0.6, 'power1.inOut');
    media('apprendre', { z: 1 }, s, T + c.len * 0.6, 'power2.out');
    play('apprendre');
    show('apprendre', c.a - T * 0.45);
    wordsIn($('.layer--apprendre .t-l'), c.a - T * 0.4, T * 0.55);
    fadeIn('.layer--apprendre .body', c.a, c.len * 0.12);
    wordsOut($('.layer--apprendre .t-l'), c.b, T * 0.45);
    fadeOut('.layer--apprendre .body', c.b, T * 0.3);
    media('apprendre', { a: 0 }, c.b + T * 0.1, T * 0.45, 'power1.in');
    hide('apprendre', c.b + T * 0.5);
  }

  /* 06 · AMPHITHÉÂTRES — « 200+ » rempli par la vidéo, on plonge dans le zéro */
  { const c = CH.amphis, l = c.len, s = c.a - T;
    frame('full', s, T, 'power3.inOut', { r: 0 });
    play('amphis', 0.88); // s'arrête sur le climatiseur, avant l'enseigne de la bibliothèque
    media('amphis', { a: 1 }, s + T * 0.4, T * 0.6, 'power1.out');
    show('amphis', c.a - T * 0.3);
    fadeIn('.amphis__cap', c.a - T * 0.25, T * 0.3, { y: 20 });
    fadeOut('.amphis__cap', c.a + l * 0.1, l * 0.05, { y: -10 });
    media('amphis', { zp: 1 }, c.a + l * 0.08, l * 0.5, 'power1.in');
    media('amphis', { under: 1 }, c.a + l * 0.5, l * 0.12);
    shade(1, c.a + l * 0.6, l * 0.1);
    wordsIn($('.layer--amphis .t-xl'), c.a + l * 0.66, l * 0.14);
    fadeIn('.layer--amphis .body', c.a + l * 0.78, l * 0.08);
    wordsOut($('.layer--amphis .t-xl'), c.b, T * 0.45);
    fadeOut('.layer--amphis .body', c.b, T * 0.3);
    shade(0, c.b, T * 0.5);
    hide('amphis', c.b + T * 0.5);
    tl.set(M.amphis, { a: 0 }, c.b + T);
  }

  /* 07 · BIBLIOTHÈQUE — le cadre se range à gauche, les rayons s'allument ; sortie : le cadre se referme vers la gauche */
  { const c = CH.biblio, s = c.a - T, items = $$('.shelf li');
    frame('left', s, T, 'power3.inOut', { r: 18 });
    tl.set(M.biblio, { z: 1.22 }, s);
    media('biblio', { a: 1 }, s + T * 0.15, T * 0.6, 'power1.inOut');
    media('biblio', { z: 1 }, s, T + c.len * 0.6, 'power2.out');
    play('biblio');
    show('biblio', c.a - T * 0.45);
    gsap.set(items, { autoAlpha: 0, x: 80 });
    tl.to(items, { autoAlpha: 0.2, x: 0, ease: 'power3.out', stagger: T * 0.08, duration: T * 0.4 }, c.a - T * 0.4);
    tl.to(items, { autoAlpha: 1, stagger: c.len * 0.17, duration: c.len * 0.1 }, c.a + c.len * 0.04);
    fadeIn('.layer--biblio .body', c.a + c.len * 0.7, c.len * 0.1);
    frame('leftShut', c.b, T * 0.6, 'power3.in');
    fadeOut(items, c.b, T * 0.45, { x: -120 }, T * 0.04);
    fadeOut('.layer--biblio .body', c.b, T * 0.3, { x: -120, y: 0 });
    hide('biblio', c.b + T * 0.6);
    tl.set(M.biblio, { a: 0 }, c.b + T * 0.6);
  }

  /* 08 · FILIÈRES — un défilé horizontal continu : il entre par la droite et ressort à gauche */
  { const c = CH.filieres, mq = $('.marquee');
    show('filieres', c.a - T * 0.6);
    tl.fromTo(mq, { x: () => innerWidth }, { x: () => -mq.scrollWidth, duration: c.len + T * 1.4 }, c.a - T * 0.6);
    wordsIn($('.filieres__title'), c.a - T * 0.3, T * 0.5);
    fadeIn('.filieres__cap', c.a, c.len * 0.1, { y: 16 });
    wordsOut($('.filieres__title'), c.b, T * 0.45);
    fadeOut('.filieres__cap', c.b, T * 0.3);
    hide('filieres', c.b + T * 0.8);
  }

  /* 09 · VIE DE CAMPUS — dans le sillage du défilé, une fenêtre arrive de la droite et s'ouvre en plein écran */
  { const c = CH.vie, l = c.len, s = c.a - T * 0.6;
    tl.set(G, { ...geo('offRight'), r: 18, pill: 0, lock: 0 }, s);
    tl.set(M.vie, { a: 1, z: 1.3 }, s);
    play('vie');
    frame('portrait', s, T * 0.6, 'power3.out');
    media('vie', { z: 1.02 }, s, T * 0.6 + l * 0.5, 'power1.out');
    frame('full', c.a + l * 0.05, l * 0.42, 'power2.inOut', { r: 0 });
    shade(1, c.a + l * 0.32, l * 0.15);
    show('vie', c.a + l * 0.4);
    wordsIn($('.layer--vie .t-l'), c.a + l * 0.44, l * 0.16);
    fadeIn('.layer--vie .body', c.a + l * 0.58, l * 0.1);
    media('vie', { z: 1.2 }, c.b, T, 'power1.in');
    wordsOut($('.layer--vie .t-l'), c.b, T * 0.45);
    fadeOut('.layer--vie .body', c.b, T * 0.3);
    hide('vie', c.b + T * 0.5);
    tl.set(M.vie, { a: 0 }, c.b + T);
  }

  /* 10 · CITÉ — fondu enchaîné avec poussée ; trois légendes calées sur la vidéo */
  { const c = CH.cite, l = c.len, s = c.a - T, steps = $$('.cite__steps li');
    tl.set(M.cite, { z: 1.2 }, s);
    media('cite', { a: 1 }, s + T * 0.1, T * 0.75, 'power1.inOut');
    media('cite', { z: 1 }, s, T + l * 0.4, 'power2.out');
    play('cite');
    show('cite', c.a - T * 0.35);
    wordsIn($('.cite__title'), c.a - T * 0.3, T * 0.45);
    const at = [[0.04, 0.3], [0.38, 0.62], [0.72, 1]]; // chambres · caméras · salle d'étude
    steps.forEach((li, i) => {
      fadeIn(li, c.a + l * at[i][0], l * 0.06, { y: 50 });
      if (i < steps.length - 1) fadeOut(li, c.a + l * at[i][1], l * 0.05, { y: -50 });
    });
    wordsOut($('.cite__title'), c.b, T * 0.45);
    fadeOut(steps.at(-1), c.b, T * 0.3, { y: -50 });
    shade(0, c.b, T * 0.6);
    hide('cite', c.b + T * 0.5);
    tl.set(M.cite, { a: 0 }, c.b + T);
  }

  /* 11 · REJOINDRE — fondu vers le ciel ; le mot UIYA revient, comme au début */
  { const c = CH.fin, l = c.len, s = c.a - T;
    tl.set(M.fin, { z: 1.14 }, s);
    media('fin', { a: 1 }, s + T * 0.1, T * 0.8, 'power1.inOut');
    media('fin', { z: 1 }, s, T + l, 'power1.out');
    play('fin');
    media('fin', { m: 1 }, c.a, l * 0.5, 'power2.out');
    shade(1, c.a + l * 0.48, l * 0.14);
    show('fin', c.a + l * 0.5);
    wordsIn($('.layer--fin .t-l'), c.a + l * 0.52, l * 0.16);
    fadeIn('.fin__cta', c.a + l * 0.68, l * 0.1);
  }
  gsap.set('.stage__shade', { opacity: 0 });
  stage.dirty = true;
  return () => tl.kill();
}

/* ============ Barre : chapitre en cours ============ */
const hudNum = $('.hud__num'), hudName = $('.hud__name'), hudFill = $('.hud__fill');
let hudIdx = -1;
function hud(time) {
  let i = 0;
  for (let k = 1; k < CHAPTERS.length; k++) if (time >= CHAPTERS[k].a - T / 2) i = k;
  const c = CHAPTERS[i];
  if (i !== hudIdx) {
    hudIdx = i;
    hudNum.textContent = String(i + 1).padStart(2, '0');
    hudName.textContent = c.title;
    // préchargement : la vidéo du chapitre suivant passe en tête de file
    const next = CHAPTERS[i + 1];
    if (next?.seq) prioritize(next.seq);
  }
  hudFill.style.transform = `scaleX(${Math.min(1, Math.max(0, (time - (c.a - T / 2)) / (c.len + T)))})`;
}
