/* Séquences d'images : chargement par priorité, images <img> décodées par le navigateur
   (pas d'ImageBitmap gardés en mémoire : ~850 images × 1,9 Mo saturaient la RAM/GPU). */

const seqs = {};
let manifest = null;
const queue = [];
let active = 0;
const MAX = 6;

export async function loadManifest() {
  manifest = await (await fetch('/seq/manifest.json')).json();
  return manifest;
}

function pump() {
  while (active < MAX && queue.length) {
    const job = queue.shift();
    active++;
    const img = new Image();
    img.decoding = 'async';
    const done = () => { active--; job.resolve(); pump(); };
    // onload et non decode() : decode() peut rester bloqué plusieurs secondes quand l'onglet est en arrière-plan
    img.onload = () => { job.seq.frames[job.i] = img; job.seq.ready++; job.seq.onFrame?.(); done(); };
    img.onerror = done;
    img.src = job.src;
  }
}

/* Charge une séquence ; l'ordre d'appel fixe la priorité (le premier appelé passe devant). */
export function load(name, { first = false, onFrame } = {}) {
  if (seqs[name]) return seqs[name];
  const m = manifest[name];
  const seq = (seqs[name] = { n: m.frames, w: m.w, h: m.h, frames: new Array(m.frames), ready: 0, onFrame });
  // On charge d'abord une image sur 4 pour que le scrub soit utilisable tout de suite, puis le reste.
  const order = [];
  for (let i = 0; i < m.frames; i += 4) order.push(i);
  for (let i = 0; i < m.frames; i++) if (i % 4) order.push(i);
  const jobs = [];
  seq.done = Promise.all(order.map((i) => new Promise((resolve) => {
    jobs.push({ seq, i, src: `${m.dir}${String(i + 1).padStart(4, '0')}.webp`, resolve });
  })));
  if (first) queue.unshift(...jobs); else queue.push(...jobs);
  pump();
  return seq;
}

export const get = (name) => seqs[name];

/* Fait passer les images restantes d'une séquence en tête de file (scène qui approche). */
export function prioritize(name) {
  const s = seqs[name];
  if (!s) return;
  const mine = queue.filter((j) => j.seq === s);
  if (!mine.length) return;
  for (const j of mine) queue.splice(queue.indexOf(j), 1);
  queue.unshift(...mine);
}

/* Image la plus proche déjà chargée. */
export function frameAt(seq, i) {
  if (!seq) return null;
  i = Math.max(0, Math.min(seq.n - 1, Math.round(i)));
  if (seq.frames[i]) return seq.frames[i];
  for (let d = 1; d < seq.n; d++) {
    if (seq.frames[i - d]) return seq.frames[i - d];
    if (seq.frames[i + d]) return seq.frames[i + d];
  }
  return null;
}
