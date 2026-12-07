/* Rendu de la scène : UN canvas plein écran, UN cadre (G) qui voyage d'un chapitre à l'autre.
   Le cadre se déforme (plein écran → arche → fenêtre → ligne…) et les vidéos des chapitres
   se superposent dedans en fondu : aucune coupure, aucune section qui glisse.

   Immersion :
   - halo : la vidéo, floutée et assombrie, déborde du cadre et teinte tout l'écran
   - parallaxe : la souris décale le cadre, l'image, le mot UIYA et les nuages à des profondeurs différentes
   - inertie : le cadre se resserre légèrement quand on défile vite
   - nuages : ils dérivent dans le ciel des chapitres « rise », devant le mot, derrière le sol

   G : x, y, w, h (fractions du viewport) · r (rayon px) · pill (0..1, arrondi maximal)
       lock (0..1) : 0 = la vidéo remplit le cadre · 1 = la vidéo reste calée sur l'écran, le cadre la découpe
   Calques : { seq, mode: 'win' | 'rise' | 'knock', s: état animé (f, z, a, …), opts } */
import { frameAt } from './frames.js';

const off = document.createElement('canvas');
const octx = off.getContext('2d');
const amb = document.createElement('canvas'); // minuscule : agrandi, il devient un flou gratuit
amb.width = 48; amb.height = 27;
const actx = amb.getContext('2d');
let VW = innerWidth, VH = innerHeight, DPR = 1;
// écrans tactiles : moins de pixels et pas de filtre de flou, pour garder 60 i/s pendant le défilement
const TOUCH = matchMedia('(pointer: coarse)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export const G = { x: 0, y: 0, w: 1, h: 1, r: 0, pill: 0, lock: 1 };

const CLOUDS = [
  { src: '/clouds/cloud1.webp', x: -0.25, y: -0.06, w: 1.35, speed: 0.6, depth: 1.2, alpha: 0.9 },
  { src: '/clouds/cloud2.webp', x: 0.35, y: 0.02, w: 1.1, speed: 1, depth: 1.8, alpha: 0.75 },
  { src: '/clouds/cloud3.webp', x: 0.05, y: 0.12, w: 0.9, speed: 1.5, depth: 2.6, alpha: 0.8 }
].map((c) => { const img = new Image(); img.src = c.src; return { ...c, img }; });

function cover(c, img, x, y, w, h, z, alpha, ox = 0, oy = 0) {
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight) * z;
  const dw = img.naturalWidth * k, dh = img.naturalHeight * k;
  const dx = x + (w - dw) / 2 + ox, dy = y + (h - dh) / 2 + oy;
  c.globalAlpha = alpha;
  c.drawImage(img, dx, dy, dw, dh);
  c.globalAlpha = 1;
  return { k, dx, dy };
}

/* image courante + fondu vers la suivante : scrub fluide même à 10 i/s */
function frames(c, seq, f, x, y, w, h, z, alpha, ox, oy) {
  const i0 = Math.floor(f), t = f - i0;
  const a = frameAt(seq, i0);
  if (!a) return null;
  const g = cover(c, a, x, y, w, h, z, alpha, ox, oy);
  if (t > 0.02) {
    const b = frameAt(seq, i0 + 1);
    if (b && b !== a) cover(c, b, x, y, w, h, z, alpha * t, ox, oy);
  }
  return g;
}

let wordRatio = 0;

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.layers = [];
    this.dirty = true;
    this.mx = 0; this.my = 0; this.tx = 0; this.ty = 0; // parallaxe (−1..1)
    this.sq = 0; // inertie (0..1)
    this.time = 0;
    this.resize();
  }

  add(layer) { this.layers.push(layer); return layer; }

  pointer(x, y) { this.tx = x; this.ty = y; }

  /* appelé à chaque image : lisse la souris et l'inertie, fait dériver les nuages */
  tick(dt, velocity) {
    this.time += dt;
    const k = 1 - Math.pow(0.001, dt); // lissage indépendant de la fréquence d'affichage
    const pmx = this.mx, pmy = this.my, psq = this.sq;
    this.mx += (this.tx - this.mx) * k * 0.6;
    this.my += (this.ty - this.my) * k * 0.6;
    const target = clamp(Math.abs(velocity) / 60);
    this.sq += (target - this.sq) * k * 0.9;
    if (Math.abs(this.mx - pmx) + Math.abs(this.my - pmy) + Math.abs(this.sq - psq) > 0.0004) this.dirty = true;
    for (const L of this.layers) if (L.mode === 'rise' && L.s.a > 0.003) { this.dirty = true; break; }
  }

  /* la scène fait 100lvh : la barre d'adresse mobile qui apparaît ou disparaît ne change pas sa taille,
     donc on ne réalloue le canvas que si la scène change vraiment (rotation, fenêtre redimensionnée) */
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    if (this.sized && w === VW && h === VH) return false;
    this.sized = true; VW = w; VH = h;
    DPR = Math.min(devicePixelRatio || 1, TOUCH ? 1.5 : 1.75, 2600 / VW);
    for (const c of [this.canvas, off]) { c.width = Math.round(VW * DPR); c.height = Math.round(VH * DPR); }
    this.dirty = true;
    return true;
  }

  draw() {
    if (!this.dirty) return;
    this.dirty = false;
    const c = this.ctx;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.clearRect(0, 0, VW, VH);

    const fullness = clamp(Math.min(G.w, G.h));
    const visible = this.layers.filter((L) => L.s.a > 0.003);
    const top = visible.at(-1);

    // 1. halo : la vidéo du dessus, floutée, remplit l'écran autour du cadre
    const area = clamp(G.w * G.h * 5);
    if (top && top.mode !== 'rise' && area > 0.01 && fullness < 0.999) {
      const img = frameAt(top.seq, top.s.f * (top.seq.n - 1));
      if (img) {
        actx.drawImage(img, 0, 0, amb.width, amb.height);
        c.save();
        c.globalAlpha = 0.55 * top.s.a * area * (1 - fullness);
        c.imageSmoothingQuality = 'high';
        if (!TOUCH) c.filter = 'blur(2px) saturate(1.3)';
        c.drawImage(amb, -VW * 0.1 + this.mx * 30, -VH * 0.1 + this.my * 30, VW * 1.2, VH * 1.2);
        c.restore();
      }
    }

    // 2. le cadre (resserré par l'inertie, décalé par la souris quand il n'est pas plein écran)
    let x = G.x * VW, y = G.y * VH, w = G.w * VW, h = G.h * VH;
    if (w < 0.5 || h < 0.5) return;
    const sq = this.sq * 0.045, free = 1 - fullness * 0.85;
    x += w * sq / 2 + this.mx * 16 * free; y += h * sq / 2 + this.my * 12 * free;
    w *= 1 - sq; h *= 1 - sq;
    const rad = Math.min(G.r + (Math.min(w, h) / 2 - G.r) * G.pill + this.sq * 36, w / 2, h / 2);
    c.save();
    c.beginPath();
    rad > 0.5 && c.roundRect ? c.roundRect(x, y, w, h, rad) : c.rect(x, y, w, h);
    c.clip();
    const lk = G.lock;
    const box = [x * (1 - lk), y * (1 - lk), w + (VW - w) * lk, h + (VH - h) * lk];
    // l'image glisse en sens inverse de la souris : sensation de profondeur derrière la vitre
    this.ox = -this.mx * VW * 0.014; this.oy = -this.my * VH * 0.014;
    for (const L of visible) this[L.mode](c, L, box);
    c.restore();
  }

  /* la vidéo dans le cadre */
  win(c, L, [x, y, w, h]) {
    frames(c, L.seq, L.s.f * (L.seq.n - 1), x, y, w, h, L.s.z * 1.035, L.s.a, this.ox, this.oy);
  }

  /* ciel · nuages · mot UIYA · sol : le mot se lève derrière l'horizon */
  rise(c, L) {
    const s = L.s, seq = L.seq, f = s.f * (seq.n - 1), z = s.z * 1.04;
    const g = frames(c, seq, f, 0, 0, VW, VH, z, s.a, this.ox, this.oy);
    if (!g) return;
    const hy = g.dy + L.opts.horizon * g.k;
    if (!wordRatio) { c.font = '900 100px "Archivo Variable"'; c.fontStretch = 'semi-expanded'; wordRatio = c.measureText('UIYA').width / 100; }
    const fs = Math.min(VH * 0.56, (VW * 0.9) / wordRatio), cap = fs * 0.72;
    const m = Math.max(s.m, s.intro || 0);
    const base = hy + cap * 1.02 - cap * 1.1 * m;
    const wx = VW / 2 - this.ox * 0.6, wy = base - this.oy * 0.4; // le mot flotte entre le ciel et le sol
    const grad = c.createLinearGradient(0, wy - cap, 0, wy);
    grad.addColorStop(0, '#B3203F');
    grad.addColorStop(1, '#3A0F33');
    c.globalAlpha = s.a;
    c.fillStyle = grad;
    c.font = `900 ${fs}px "Archivo Variable"`; c.fontStretch = 'semi-expanded';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillText('UIYA', wx, wy);
    c.globalAlpha = 1;
    // nuages : devant le mot, derrière le sol ; ils dérivent avec le temps et avec le défilement
    for (const cl of CLOUDS) {
      if (!cl.img.complete || !cl.img.naturalWidth) continue;
      const cw = VW * cl.w, ch = cw * (cl.img.naturalHeight / cl.img.naturalWidth);
      const span = VW + cw;
      let cx = (cl.x * VW + this.time * 9 * cl.speed + s.f * VW * 0.5 * cl.speed - this.ox * cl.depth) % span;
      if (cx < 0) cx += span;
      cx -= cw;
      const cy = cl.y * VH + (hy - VH * 0.62) * 0.5 - this.oy * cl.depth;
      c.globalAlpha = cl.alpha * s.a;
      c.drawImage(cl.img, cx, cy, cw, ch);
    }
    c.globalAlpha = 1;
    // le sol repasse devant le mot et les nuages
    octx.setTransform(DPR, 0, 0, DPR, 0, 0);
    octx.globalCompositeOperation = 'source-over';
    octx.clearRect(0, 0, VW, VH);
    frames(octx, seq, f, 0, 0, VW, VH, z, 1, this.ox, this.oy);
    const mask = octx.createLinearGradient(0, hy - 6, 0, hy + 18);
    mask.addColorStop(0, 'rgba(0,0,0,0)');
    mask.addColorStop(1, 'rgba(0,0,0,1)');
    octx.globalCompositeOperation = 'destination-in';
    octx.fillStyle = mask;
    octx.fillRect(0, 0, VW, VH);
    this.blit(c, s.a);
  }

  /* « 200+ » rempli par la vidéo ; on plonge dans le premier zéro */
  knock(c, L) {
    const s = L.s, seq = L.seq, f = s.f * (seq.n - 1);
    if (s.under > 0) frames(c, seq, f, 0, 0, VW, VH, 1.07, s.a * s.under, this.ox, this.oy);
    if (s.under >= 1) return;
    const fs = Math.min(VW * 0.42, VH * 0.74);
    const zp = s.zp, Z = 1 + 38 * zp * zp * zp;
    octx.setTransform(DPR, 0, 0, DPR, 0, 0);
    octx.globalCompositeOperation = 'source-over';
    octx.clearRect(0, 0, VW, VH);
    octx.font = `900 ${fs}px "Archivo Variable"`; octx.fontStretch = 'semi-expanded';
    octx.textAlign = 'left';
    octx.textBaseline = 'alphabetic';
    const tot = octx.measureText('200+').width, w2 = octx.measureText('2').width, w0 = octx.measureText('0').width;
    // les chiffres flottent un peu devant la vidéo (parallaxe opposée)
    const tx = VW / 2 - tot / 2 - this.ox * 0.8, by = VH * 0.48 + fs * 0.34 - this.oy * 0.8;
    const ox = tx + w2 + w0 * 0.5, oy = by - fs * 0.36;
    const px = ox + (VW / 2 - ox) * zp, py = oy + (VH / 2 - oy) * zp;
    octx.save();
    octx.translate(px, py); octx.scale(Z, Z); octx.translate(-ox, -oy);
    octx.fillStyle = '#000';
    octx.fillText('200+', tx, by);
    octx.restore();
    octx.globalCompositeOperation = 'source-in';
    frames(octx, seq, f, 0, 0, VW, VH, 1.07, 1, this.ox, this.oy);
    this.blit(c, s.a * (1 - s.under));
  }

  blit(c, alpha) {
    c.globalAlpha = alpha;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(off, 0, 0);
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.globalAlpha = 1;
  }
}
