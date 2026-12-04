# UIYA — site immersif (v3)

    npm install
    npm run dev      # http://localhost:5173
    npm run build

- `src/main.js` : tableau `SCENES` (contenu + fenêtre vidéo de début/fin `a`/`b` + effet `fx`)
  - `depth` : ciel / texte géant / sol qui monte (parallaxe à 3 plans) — réglage `h0` = ligne d'horizon dans l'image
  - `knock` : texte rempli par la vidéo, zoom jusqu'au plein cadre
- `public/seq/<section>/NNNN.webp` : séquences vidéo recadrées (filigranes retirés) + `manifest.json`
- `src/style.css` : variables OKLCH ; `--accent` PROVISOIRE (à caler sur le logo UIYA)
- Polices embarquées : Instrument Serif + Inter

Reste à faire : modèle 3D des blocs (Blender → glb → Three.js), carte Leaflet, pages secondaires.
