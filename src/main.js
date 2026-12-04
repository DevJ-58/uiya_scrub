import './style.css';
import '@fontsource-variable/inter';
import '@fontsource/playfair-display/700-italic.css';
import '@fontsource/playfair-display/900.css';
import '@fontsource/jetbrains-mono/500.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CustomEase } from 'gsap/CustomEase';
import { Flip } from 'gsap/Flip';
import { Observer } from 'gsap/Observer';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { CAMPUS_POINTS } from './data/campus.js';

gsap.registerPlugin(ScrollTrigger, CustomEase, Flip, Observer, DrawSVGPlugin, SplitText);
CustomEase.create('uiya', '.76,0,.24,1');
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const sm = (t) => t * t * (3 - 2 * t);

/* a / b = fenêtre vidéo au début / à la fin de la scène (le scroll la fait évoluer)
   full · ctr · wr · wl · none  —  fx : depth (plans de profondeur) · knock (texte rempli par la vidéo) */
import { SCENES } from './core/scenes.js';

/* ---------- DOM ---------- */
const lines = (arr) => arr.map((t) => `<span class="l"><span>${t}</span></span>`).join('');
const meta = (s, i) => `<div class="meta"><b>${String(i + 1).padStart(2, '0')}</b>${s.name}</div>`;
$('#story').innerHTML = SCENES.map((s, i) => {
  let h;
  const copy = `<div class="copy"><h2 class="title">${lines(s.title || [])}</h2><div><p class="body">${s.body || ''}</p></div></div>`;
  if (s.id === 'hero') h = `<h1 class="hv">UIYA — Université Internationale de Yamoussoukro</h1>${meta(s, i)}
    <div class="copy glass"><p class="hname">Université Internationale de Yamoussoukro</p><div><p class="body">Licence et Master, dans un campus pensé pour apprendre.</p><span class="cue">Défiler</span></div></div>`;
  else if (s.type === 'stmt') h = `${meta(s, i)}<p class="st">${s.words.split(' ').map((w) => `<span class="w${w[0] === '*' ? ' e' : ''}">${w.replace('*', '')}</span>`).join(' ')}</p><span></span>`;
  else if (s.type === 'stats') h = `${meta(s, i)}
    <div class="big"><span class="n" data-n>300</span><p class="cap">étudiants aujourd’hui, contre 300 à l’ouverture</p></div>
    <ul class="facts"><li class="glass"><b>8</b><span>années d’existence</span></li><li class="glass"><b>7</b><span>nouvelles filières</span></li><li class="glass"><b>2</b><span>cycles : licence et master</span></li></ul>`;
  else if (s.type === 'knock') h = `${meta(s, i)}<p class="kn1 glass" data-kn="1">Plus de 200 places par amphithéâtre climatisé</p>
    <div class="kn2" data-kn="2"><h2 class="title">${lines(['Étudier', 'dans de <em>bonnes</em>', 'conditions'])}</h2><p class="body">Des amphithéâtres climatisés et lumineux, conçus pour accueillir de grands effectifs.</p></div>`;
  else if (s.type === 'hl') h = `${meta(s, i)}<div class="copy"><ul class="hl">${s.hl.map((t) => `<li>${t}</li>`).join('')}</ul><div><p class="body">${s.body}</p></div></div>`;
  else if (s.type === 'track') h = `${meta(s, i)}<h2 class="title">${lines(['Sept nouvelles filières,', 'six domaines <em>d’avenir</em>'])}</h2>
    <div class="rail"><ol>${s.list.map((t, k) => `<li class="glass"><span class="i">${String(k + 1).padStart(2, '0')}</span><span class="t">${t}</span><span class="s">Licence · Master</span></li>`).join('')}</ol></div>`;
  else if (s.type === 'end') h = `${meta(s, i)}<span></span><div class="row"><p class="title" style="font-size:clamp(2rem,4.6vw,5.4rem)">${lines(['Une élite engagée', 'et <em>responsable</em>'])}</p>
    <div><a class="cta glass" href="#contact">Rejoindre l’UIYA <span>→</span></a><p class="legal" style="margin-top:1.4rem">Yamoussoukro · Côte d’Ivoire</p></div></div>`;
  else h = `${meta(s, i)}${copy}`;
  if (s.mq) h += `<div class="mq" aria-hidden="true">${s.mq} — ${s.mq} —</div>`;
  return `<section class="scene ${s.lay || ''} ${s.cls || ''} ${s.type || ''}" id="${s.id}" style="height:${s.vh}vh"><div class="sticky">${h}</div></section>`;
}).join('');

function buildMenu() {
  const overlay = $('#menu-overlay'), button = $('.menu-button'), scenes = $('.menu-scenes');
  scenes.innerHTML = SCENES.map((s, i) =>
    `<a href="#${s.id}" class="menu-link" data-scene="${i}"${i === 0 ? ' aria-current="true"' : ''}><span>${String(i + 1).padStart(2, '0')}</span><b>${s.name}</b><i></i></a>`
  ).join('');
  const story = $('#story'), links = [...overlay.querySelectorAll('.menu-link,.menu-join')];
  let open = false, previousFocus;

  const closeMenu = () => {
    if (!open) return;
    open = false;
    button.setAttribute('aria-expanded', 'false');
    overlay.setAttribute('aria-hidden', 'true');
    story.inert = false;
    if (lenis) lenis.start();
    const done = () => { overlay.inert = true; previousFocus?.focus(); };
    if (RM) { overlay.style.opacity = '0'; gsap.delayedCall(.4, done); }
    else gsap.to(overlay, { clipPath: 'circle(0px at calc(100% - 64px) 38px)', duration: .55, ease: 'uiya', onComplete: done });
  };

  const openMenu = () => {
    open = true;
    previousFocus = document.activeElement;
    button.setAttribute('aria-expanded', 'true');
    overlay.setAttribute('aria-hidden', 'false');
    overlay.inert = false;
    story.inert = true;
    if (lenis) lenis.stop();
    overlay.focus?.();
    if (RM) gsap.to(overlay, { opacity: 1, duration: .25 });
    else gsap.timeline()
      .set(overlay, { clipPath: 'circle(0px at calc(100% - 64px) 38px)', opacity: 1 })
      .to(overlay, { clipPath: 'circle(150% at calc(100% - 64px) 38px)', duration: .9, ease: 'uiya' })
      .fromTo(overlay.querySelectorAll('.menu-link,.menu-card,.menu-legal'), { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: .55, stagger: .04, ease: 'expo.out' }, .15);
  };

  button.addEventListener('click', () => open ? closeMenu() : openMenu());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) closeMenu();
    if (e.key === 'Tab' && open) {
      const focusable = [...overlay.querySelectorAll('a,button,[tabindex]:not([tabindex="-1"])')].filter((el) => !el.hidden);
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  links.forEach((link) => link.addEventListener('click', (e) => {
    e.preventDefault();
    const target = $(link.getAttribute('href'));
    closeMenu();
    if (target) {
      if (lenis) lenis.scrollTo(target, { duration: 2.2, easing: (t) => 1 - Math.pow(1 - t, 4) });
      else target.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
    }
  }));
  overlay.inert = true;
}

/* ---------- Séquences ---------- */
const canvas = $('#stage'), ctx = canvas.getContext('2d');
const off = document.createElement('canvas'), octx = off.getContext('2d');
const seqs = {}; let manifest, loaded = 0, toLoad = 1;
function loadSeq(n) {
  if (seqs[n]) return seqs[n].p;
  const m = manifest[n], s = (seqs[n] = { n: m.frames, b: new Array(m.frames) });
  s.p = (async () => {
    for (let i = 0; i < m.frames; i += 10) {
      await Promise.all(Array.from({ length: Math.min(10, m.frames - i) }, async (_, j) => {
        try { const r = await fetch(`${m.dir}${String(i + j + 1).padStart(4, '0')}.webp`); s.b[i + j] = await createImageBitmap(await r.blob()); } catch {}
        loaded++; $('#load .pc').textContent = Math.min(100, Math.round((loaded / toLoad) * 100));
      }));
    }
  })();
  return s.p;
}
const near = (s, i) => { if (!s) return null; i = clamp(Math.round(i), 0, s.n - 1); if (s.b[i]) return s.b[i]; for (let d = 1; d < s.n; d++) { if (s.b[i - d]) return s.b[i - d]; if (s.b[i + d]) return s.b[i + d]; } return null; };

/* ---------- Géométrie ---------- */
let VW = innerWidth, VH = innerHeight, K = 1, RECT = {}, tops = [], cur = -1, lenis, scrimV = 0, lastKey = '', immersiveStage = null;
function rects() {
  const w = VW, h = VH, por = w / h < 0.9;
  RECT = { none: { x: 0, y: 0, w, h, o: 0 }, full: { x: 0, y: 0, w, h, o: 1 },
    ctr: por ? { x: w * 0.08, y: h * 0.22, w: w * 0.84, h: h * 0.3, o: 1 } : { x: w * 0.3, y: h * 0.26, w: w * 0.4, h: h * 0.42, o: 1 },
    wr: por ? { x: w * 0.05, y: h * 0.14, w: w * 0.9, h: h * 0.28, o: 1 } : { x: w * 0.47, y: h * 0.25, w: w * 0.49, h: h * 0.5, o: 1 },
    wl: por ? { x: w * 0.05, y: h * 0.14, w: w * 0.9, h: h * 0.28, o: 1 } : { x: w * 0.04, y: h * 0.25, w: w * 0.49, h: h * 0.5, o: 1 } };
}
function resize() {
  VW = innerWidth; VH = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 2); K = Math.min(dpr, 2000 / VW);
  for (const c of [canvas, off]) { c.width = Math.round(VW * K); c.height = Math.round(VH * K); }
  rects(); lastKey = '';
}
const lerpR = (a, b, t) => { const o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * t; return o; };
const measure = () => { tops = SCENES.map((s) => { const e = document.getElementById(s.id); return { top: e.offsetTop, h: e.offsetHeight }; }); };

/* ---------- Primitives de dessin ---------- */
function put(c, b, rc, z, a) {
  const k = Math.max(rc.w / b.width, rc.h / b.height) * z, w = b.width * k, h = b.height * k;
  c.globalAlpha = a; c.drawImage(b, rc.x + (rc.w - w) / 2, rc.y + (rc.h - h) / 2, w, h);
}
function clipped(c, rc, fn) {
  c.save();
  c.beginPath();
  const fullness = Math.min(rc.w / VW, rc.h / VH);
  const radius = rc.w === VW && rc.h === VH ? 0 : 28 * (1 - clamp(fullness * 1.25));
  if (radius > 0 && typeof c.roundRect === 'function') c.roundRect(rc.x, rc.y, rc.w, rc.h, radius);
  else c.rect(rc.x, rc.y, rc.w, rc.h);
  c.clip();
  fn();
  c.restore();
  if (radius > 0) {
    c.save();
    c.strokeStyle = 'rgba(255,255,255,.5)';
    c.lineWidth = 1;
    c.beginPath();
    if (typeof c.roundRect === 'function') c.roundRect(rc.x, rc.y, rc.w, rc.h, radius);
    else c.rect(rc.x, rc.y, rc.w, rc.h);
    c.stroke();
    c.restore();
  }
}
function frames(c, s, f, rc, z, a) { // image courante + fondu vers la suivante = fluidité entre deux images
  const i0 = Math.floor(f), a1 = f - i0, b0 = near(s, i0); if (b0) put(c, b0, rc, z, a);
  if (a1 > 0.02) { const b1 = near(s, i0 + 1); if (b1) put(c, b1, rc, z, a * a1); }
}

/* PROFONDEUR : ciel · texte géant · sol qui monte (parallaxe à trois plans) */
let tw = 0;
function depth(sc, p, ga) {
  const s = seqs[sc.seq], b = near(s, p * (s?.n - 1 || 0)); if (!b) return;
  const bw = b.width, bh = b.height, base = Math.max(VW / bw, VH / bh);
  const zs = 1 + 0.09 * p, zg = sc.dir > 0 ? 1 + 0.55 * p : 1 + 0.12 * p, ks = base * zs, kg = base * zg;
  put(ctx, b, RECT.full, zs, ga);
  const sh = (bh - sc.h0) * kg, gt = VH - sh; // sommet du sol à l'écran
  if (!tw) { ctx.font = '900 100px "Playfair Display"'; tw = ctx.measureText('UIYA').width / 100; }
  const fs = Math.min(VH * 0.74, (VW * 0.92) / tw) * (sc.dir > 0 ? 1 + 0.14 * p : 1), cap = fs * 0.7;
  const e = sc.dir > 0 ? sm(clamp(p / 0.5)) : sm(clamp((p - 0.08) / 0.5));
  const by = sc.dir > 0 ? gt + cap * 0.2 * (1 - e) - cap * 0.34 * clamp((p - 0.5) * 2) : gt - cap * 0.04 + cap * 1.02 * e;
  const al = sc.dir > 0 ? 1 - sm(clamp((p - 0.72) / 0.22)) : 1;
  const mark = ctx.createLinearGradient(VW * 0.18, 0, VW * 0.82, 0);
  mark.addColorStop(0, '#A81D3A');
  mark.addColorStop(.45, '#5D1340');
  mark.addColorStop(1, '#050649');
  ctx.globalAlpha = ga * al; ctx.fillStyle = mark; ctx.font = `900 ${fs}px "Playfair Display"`; ctx.textAlign = 'center';
  ctx.fillText('UIYA', VW / 2, by);
  octx.setTransform(K, 0, 0, K, 0, 0); octx.clearRect(0, 0, VW, VH); octx.globalCompositeOperation = 'source-over'; octx.globalAlpha = 1;
  octx.drawImage(b, 0, sc.h0, bw, bh - sc.h0, (VW - bw * kg) / 2, gt, bw * kg, sh);
  const g = octx.createLinearGradient(0, gt, 0, gt + 70); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
  octx.globalCompositeOperation = 'destination-in'; octx.fillStyle = g; octx.fillRect(0, 0, VW, VH);
  ctx.globalAlpha = ga; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(off, 0, 0); ctx.setTransform(K, 0, 0, K, 0, 0);
}

/* KNOCK : « 200 » rempli par la vidéo, on zoome à l'intérieur jusqu'au plein cadre */
function knock(sc, p, ga) {
  const s = seqs[sc.seq], f = p * (s?.n - 1 || 0), b = near(s, f); if (!b) return;
  const zp = sm(clamp((p - 0.14) / 0.62)), Z = 1 + 30 * zp * zp, fs = Math.min(VW * 0.4, VH * 0.8), by = VH * 0.5 + fs * 0.33;
  octx.setTransform(1, 0, 0, 1, 0, 0); octx.globalCompositeOperation = 'source-over'; octx.clearRect(0, 0, off.width, off.height);
  octx.setTransform(K, 0, 0, K, 0, 0); octx.font = `900 ${fs}px "Playfair Display"`; octx.textAlign = 'left'; octx.fillStyle = '#000';
  const w2 = octx.measureText('2').width, w0 = octx.measureText('0').width, tot = octx.measureText('200+').width;
  const ox = VW / 2 - tot / 2 + w2 + w0 * 0.17, oy = by - fs * 0.33;
  const px = ox + (VW / 2 - ox) * zp, py = oy + (VH / 2 - oy) * zp;
  octx.save(); octx.translate(px, py); octx.scale(Z, Z); octx.translate(-ox, -oy); octx.fillText('200+', VW / 2 - tot / 2, by); octx.restore();
  octx.globalCompositeOperation = 'source-in'; octx.setTransform(K, 0, 0, K, 0, 0); put(octx, b, RECT.full, 1.04, 1);
  const ua = sm(clamp((p - 0.6) / 0.28));
  put(ctx, b, RECT.full, 1.04, ga * ua);
  ctx.globalAlpha = ga; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(off, 0, 0); ctx.setTransform(K, 0, 0, K, 0, 0);
}

/* ---------- Boucle maître ---------- */
const prog = $('#prog'), scrim = $('#scrim');
let themeDark = false;
function tick() {
  const y = lenis ? lenis.scroll : scrollY;
  $('.bar')?.classList.toggle('scrolled', y > 80);
  let k = 0; for (let i = 1; i < tops.length; i++) if (y >= tops[i].top - VH) k = i;
  cur = k; const sc = SCENES[k], t = tops[k], prev = k ? SCENES[k - 1] : null;
  const roman = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  const folio = $('#folio');
  if (folio) folio.textContent = `${roman[k] || String(k + 1)} / XI`;
  $$('.menu-link').forEach((link, i) => {
    if (i === k) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
  const p = clamp((y - t.top) / Math.max(1, t.h - VH));
  const u = prev && y < t.top ? sm(clamp((y - (t.top - VH)) / VH)) : 1;
  const key = `${k}|${p.toFixed(4)}|${u.toFixed(3)}`;
  if (key !== lastKey) {
    lastKey = key; ctx.setTransform(K, 0, 0, K, 0, 0); ctx.clearRect(0, 0, VW, VH);
    const ps = prev && seqs[prev.seq], bp = ps && u < 1 ? near(ps, ps.n - 1) : null;
    let target = 0, rc = RECT.full;
    if (sc.fx) {
      if (bp) { clipped(ctx, RECT[prev.b], () => put(ctx, bp, RECT[prev.b], 1 + (prev.zoom || 0.06), 1 - u)); }
      sc.fx === 'depth' ? depth(sc, p, u) : knock(sc, p, u);
      target = sc.fx === 'depth' ? 0.9 : 0;
    } else if (sc.seq) {
      rc = lerpR(RECT[sc.a], RECT[sc.b], sm(clamp(p / 0.42)));
      if (prev && u < 1) rc = lerpR(RECT[prev.b], rc, u);
      const s = seqs[sc.seq], z = RM ? 1 : 1 + (sc.zoom || 0.06) * p;
      if (rc.o > 0.01) clipped(ctx, rc, () => {
        frames(ctx, s, p * (s.n - 1), rc, z, rc.o);
        if (bp) put(ctx, bp, rc, 1 + (prev.zoom || 0.06), rc.o * (1 - u));
      });
      target = (rc.o * rc.w * rc.h) / (VW * VH);
    }
    ctx.globalAlpha = 1; scrimV += (target - scrimV) * 0.25; scrim.style.opacity = scrimV;
    if (immersiveStage) {
      const s = sc.seq && seqs[sc.seq];
      const f = s ? p * (s.n - 1) : 0;
      const i0 = Math.floor(f);
      immersiveStage.setFramePair(near(s, i0), near(s, i0 + 1));
      immersiveStage.setState({
        rect: rc,
        radius: rc.w === VW && rc.h === VH ? 0 : 28 * (1 - clamp(Math.min(rc.w / VW, rc.h / VH) * 1.25)),
        mix: s ? f - i0 : 0,
        velocity: lenis ? lenis.velocity / 12 : 0,
        transition: sc.fx === 'knock' ? 0 : 0,
        zoom: sc.fx === 'knock' ? 1 + 30 * sm(clamp((p - 0.14) / 0.62)) ** 2 : 1 + (sc.zoom || 0.06) * p,
        mouseX: 0,
        mouseY: 0
      });
    }
    let desiredDark;
    if (sc.fx === 'knock') desiredDark = p > 0.7;
    else if (sc.fx === 'depth') desiredDark = false;
    else desiredDark = themeDark ? target >= 0.45 : target >= 0.55;
    themeDark = desiredDark;
    document.body.dataset.theme = themeDark ? 'dark' : 'light';
    const lt = sc.fx === 'depth' && u > 0.5; document.body.classList.toggle('light', lt); scrim.classList.toggle('b', sc.fx === 'depth');
  }
  prog.style.transform = `scaleX(${clamp(y / (document.body.scrollHeight - VH))})`;
}

/* ---------- Texte : révélations (temps) + éléments liés au scroll (scrub) ---------- */
const plays = [];
function buildText() {
  SCENES.forEach((sc) => {
    const el = document.getElementById(sc.id), S = (q) => el.querySelectorAll(q);
    const ls = S('.l>span'), fx = S('.meta,.body:not(.kn2 .body),.cue,.cap,.facts li,.cta,.legal,.rail li,.hname,.hl,.kn1');
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });
    if (sc.type !== 'knock') tl.fromTo(ls, { yPercent: 112 }, { yPercent: 0, duration: 1.3, stagger: 0.09 }, 0);
    tl.fromTo(S('.meta'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 0.1);
    if (sc.type !== 'stmt' && sc.type !== 'hl' && sc.type !== 'knock') tl.fromTo([...fx].filter((n) => !n.classList.contains('meta')), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.07 }, 0.2);
    else if (sc.type === 'hl') tl.fromTo(S('.body'), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 1 }, 0.4);
    if (!RM) {
      const trg = { trigger: el, start: 'top top', end: 'bottom bottom', scrub: true };
      if (sc.type === 'stmt') gsap.fromTo(S('.w'), { opacity: 0.14 }, { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { ...trg, start: 'top 55%', end: 'bottom 75%' } });
      if (sc.type === 'hl') gsap.fromTo(S('.hl li'), { opacity: 0.16 }, { opacity: 1, ease: 'none', stagger: { each: 0.3 }, scrollTrigger: { ...trg, start: 'top 30%', end: 'bottom 80%' } });
      if (sc.mq) gsap.fromTo($('.mq', el), { xPercent: 6 }, { xPercent: -52, ease: 'none', scrollTrigger: { ...trg, start: 'top bottom', end: 'bottom top' } });
      if (sc.type === 'stats') { const n = $('[data-n]', el), o = { v: 300 };
        gsap.to(o, { v: 2000, ease: 'none', snap: { v: 10 }, scrollTrigger: { ...trg, start: 'top 45%', end: 'bottom 85%' },
          onUpdate: () => (n.textContent = Math.round(o.v).toLocaleString('fr-FR').replace(/\s/g, ' ')) }); }
      if (sc.type === 'knock') {
        gsap.timeline({ scrollTrigger: trg }).fromTo('.kn1', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.06 }, 0.02).to('.kn1', { autoAlpha: 0, duration: 0.07 }, 0.15)
          .fromTo('.kn2', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.1 }, 0.82);
        gsap.fromTo(S('.kn2 .l>span'), { yPercent: 112 }, { yPercent: 0, stagger: 0.02, ease: 'none', scrollTrigger: { ...trg, start: 'top 20%', end: 'bottom bottom' } });
      }
      if (sc.type === 'track') { const ol = $('ol', el);
        gsap.to(ol, { x: () => -(ol.scrollWidth - VW + parseFloat(getComputedStyle($('.sticky', el)).paddingLeft) * 2), ease: 'none',
          scrollTrigger: { ...trg, invalidateOnRefresh: true } }); }
      if (sc.id === 'hero') gsap.to(S('.hname,.body,.cue'), { autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: '28% top', scrub: true } });
    } else tl.progress(1);
    if (!RM && sc.type !== 'knock') {
      const st = ScrollTrigger.create({ trigger: el, start: 'top 38%', end: 'bottom 62%',
        onToggle: (s) => { if (!document.body.classList.contains('ready')) return; s.isActive ? tl.timeScale(1).play() : tl.timeScale(1.8).reverse(); } });
      plays.push({ st, tl });
    }
  });
}

/* ---------- Démarrage ---------- */
(async function init() {
  buildMenu();
  manifest = await (await fetch('/seq/manifest.json')).json();
  toLoad = manifest.hero.frames + manifest.campus.frames;
  await Promise.all([loadSeq('hero'), loadSeq('campus'), document.fonts.load('900 100px "Playfair Display"'), document.fonts.load('700 italic 100px "Playfair Display"'), document.fonts.ready]);
  resize(); measure(); buildText();
  if (matchMedia('(max-width:768px)').matches) {
    const campus = $('#campus .sticky');
    const mobile = document.createElement('div');
    mobile.className = 'campus-mobile';
    mobile.innerHTML = CAMPUS_POINTS.map((point) => `<details><summary>${point.nom}</summary><p>${point.caracteristiques.join(' · ')}</p></details>`).join('');
    campus?.append(mobile);
  } else if (!RM) {
    try {
      const canvas = $('#campus-3d');
      canvas.hidden = false;
      const { createCampusFlight } = await import('./core/campus3d.js');
      createCampusFlight(canvas, gsap, ScrollTrigger);
    } catch {
      $('#campus-3d').hidden = true;
    }
  }
  const filierePanel = $('#filieres-panel'), filiereTitle = $('#filieres-title');
  let flippedCard = null;
  $$('.rail li').forEach((card) => card.addEventListener('click', () => {
    if (RM) return;
    flippedCard = card;
    const title = card.querySelector('.t')?.textContent || '';
    filiereTitle.textContent = title;
    const state = Flip.getState(card);
    filierePanel.hidden = false;
    Flip.from(state, { duration: .75, ease: 'uiya', absolute: true });
  }));
  if (!RM) Observer.create({
    target: $('.rail'),
    type: 'touch,pointer',
    onPress: () => document.body.classList.add('dragging'),
    onRelease: () => document.body.classList.remove('dragging')
  });
  $('.filieres-close')?.addEventListener('click', () => {
    if (!flippedCard) return;
    const state = Flip.getState(filierePanel);
    filierePanel.hidden = true;
    Flip.from(state, { duration: .55, ease: 'uiya', onComplete: () => { flippedCard = null; } });
  });
  addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && filierePanel && !filierePanel.hidden) $('.filieres-close')?.click();
  });
  addEventListener('resize', () => { resize(); measure(); ScrollTrigger.refresh(); });
  ScrollTrigger.addEventListener('refresh', measure);
  if (!RM) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const tg = $(a.getAttribute('href')); if (tg) { e.preventDefault(); lenis.scrollTo(tg, { duration: 2.4, easing: (t) => 1 - Math.pow(1 - t, 4) }); } }));
  }
  if (!RM && matchMedia('(min-width: 769px)').matches) {
    try {
      const { createStage } = await import('./core/stage.js');
      immersiveStage = await createStage($('#webgl-stage'), {
        onContextLost: () => { canvas.hidden = false; $('#webgl-stage').hidden = true; immersiveStage = null; }
      });
      canvas.hidden = true;
      const first = near(seqs.hero, 0);
      if (first) immersiveStage.setFramePair(first, near(seqs.hero, 1) || first);
    } catch {
      canvas.hidden = false;
      $('#webgl-stage').hidden = true;
    }
  } else {
    $('#webgl-stage').hidden = true;
  }
  gsap.ticker.add(tick); tick();
  gsap.timeline().to('#load .ln', { yPercent: -12, duration: 0.6, ease: 'power2.out' }, 0)
    .to('#load', { yPercent: -100, duration: RM ? 0 : 1.2, ease: 'expo.inOut', onStart: () => document.body.classList.add('ready') }, 0.5)
    .add(() => plays.forEach((q) => q.st.isActive && q.tl.play()), 1.1);
  if (!RM && matchMedia('(pointer:fine)').matches) {
    const c = $('#cur'); let x = 0, y = 0, cx = 0, cy = 0; c.style.opacity = 1;
    addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; });
    gsap.ticker.add(() => { cx += (x - cx) * 0.16; cy += (y - cy) * 0.16; c.style.transform = `translate3d(${cx}px,${cy}px,0)`; });
    document.addEventListener('pointerover', (e) => c.classList.toggle('on', !!e.target.closest('a')));
  }
  for (const n of ['apprendre', 'amphis', 'biblio', 'vie', 'cite', 'cloture']) await loadSeq(n);
})();
