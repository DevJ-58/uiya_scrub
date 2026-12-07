# UIYA — site immersif (V7, scène continue)

    npm install
    npm run dev      # http://localhost:5173
    npm run build

## Principe

Une **scène fixe** (`<main class="stage">`) : un seul canvas plein écran + un calque de texte par chapitre.
Sous la scène, une **piste** (`#track`) dont la hauteur fixe la durée du récit. Rien ne s'épingle ni ne glisse :
une **timeline GSAP unique**, scrubée sur toute la piste, fait tout avancer.

- Unité de temps = 1 vh de défilement. Chaque chapitre (`CHAPTERS` dans `src/main.js`) a une durée `len` ;
  entre deux chapitres, une transition `T` où sortant et entrant se chevauchent.
- **Le cadre `G`** (`src/core/stage.js`) est l'élément qui voyage : plein écran → ligne d'horizon (paupière)
  → point → arche → fenêtre droite → plein écran → fenêtre gauche → fermeture → arrivée par la droite → plein écran.
  Les vidéos des chapitres se superposent dedans en fondu.
  - `lock: 1` : la vidéo reste calée sur l'écran, le cadre la découpe · `lock: 0` : la vidéo remplit le cadre
  - `pill: 1` : arrondi maximal (arche)
- Modes de calque : `win` (vidéo), `rise` (mot UIYA derrière l'horizon), `knock` (« 200+ » rempli par la vidéo).
- Immersion (`stage.js`) : halo (la vidéo floutée déborde autour du cadre), parallaxe à la souris
  (image, mot UIYA et nuages à des profondeurs différentes), inertie du cadre selon la vitesse de défilement,
  nuages `public/clouds/` qui dérivent devant le mot UIYA.
- Logos détourés : `public/logo-uiya-embleme-blanc.png` (barre), `logo-uiya-blanc.png` (pied de page),
  `logo-uiya.png` (couleur, fond transparent, pour fonds clairs).
- Typographie : une seule famille sans empattement, Archivo (variable en graisse et en largeur), proche du logo :
  titres en Archivo 800 étroit (76 %, comme « UNIVERSITÉ INTERNATIONALE »), mot UIYA en 900 élargi.
- Mobile : scène en `100lvh` (la barre d'adresse ne redimensionne plus le canvas), scrub lissé à 0,6 s au doigt,
  pas de grain ni de flou d'arrière-plan, densité de pixels limitée à 1,5.
- `src/core/menu.js` : menu plein écran avec aperçu du chapitre survolé.
- `src/core/frames.js` : séquences `public/seq/<nom>/NNNN.webp` chargées par priorité (chapitre suivant en tête).
- Ancres `#hero`, `#campus`… générées dans la piste pour le menu et le pied de page.

## Pièges GSAP rencontrés

- Pas de `fromTo` + `stagger` dans une timeline scrubée : rejoué à l'envers, GSAP efface le style des cibles 2..n.
  Poser l'état de départ avec `gsap.set`, animer avec `.to`.
- Ne pas réécrire `textContent` d'un élément découpé par SplitText : écrire dans le mot `.w` qu'il contient.

## À vérifier / compléter

- Chiffres : 2 000 étudiants aujourd'hui, 300 à l'ouverture, 8 ans, 7 filières dans 6 domaines (6 noms listés).
- Pied de page : téléphone et e-mail.
