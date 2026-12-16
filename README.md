# Portfolio — André Pereira

Site statique, sans build, publié avec GitHub Pages sur `portfolio.apereira.dev`.

Direction artistique « Sans Issue » : le site est lu comme un plan. Un fil unique traverse les salles au défilement et finit sur la sortie du pied de page.

## Structure

- `index.html` : tout le contenu (projets, compétences, profil, fenêtres de projet).
- `css/styles.css` : styles, responsive, animations, `prefers-reduced-motion`.
- `js/script.js` : tracé du fil, salle courante, apparitions, fenêtres de projet, plan des compétences.
- `assets/fonts/` : Big Shoulders Display, Archivo et JetBrains Mono, hébergées localement (licence SIL OFL).
- `assets/media/` : versions optimisées des visuels (WebP, vidéos MP4 à la place des GIF, image Open Graph, icônes).
- `assets/images/` : images originales, conservées telles quelles.
- `favicon.svg`, `CNAME`, `.nojekyll`.

Tous les chemins sont relatifs : le site fonctionne aussi bien sur le domaine personnalisé que sur `byadr.github.io/portfolio/`.

## Tester en local

```sh
python3 -m http.server 8080
```

Puis ouvrir http://localhost:8080/.

## Déployer sur GitHub Pages

1. Sur GitHub : Settings › Pages.
2. Source : « Deploy from a branch ».
3. Branche : `mockup` (ou la branche dans laquelle le site a été fusionné), dossier `/ (root)`.
4. Enregistrer. Le fichier `CNAME` garde le domaine `portfolio.apereira.dev`.

Aucune étape de build, aucune dépendance, aucun secret.

## Modifier un projet

Chaque projet a deux blocs dans `index.html` : sa pièce dans `.plan` (le bouton `data-dossier`) et sa fenêtre `<dialog id="dossier-…">`. Les deux portent le même identifiant.

## Crédits

- Polices : Big Shoulders Display, Archivo, JetBrains Mono (Google Fonts, SIL Open Font License).
- Visuels : captures des projets d'André Pereira (dépôts Labyrinthe, Hackathon-Lapin, SpacEx) et des jeux présentés.
- Les captures de Mission SpacEx montrent des modèles 3D sous licence Creative Commons, crédités dans le dépôt SpacEx : « Low Poly Earth » de Konstantin Keller (CC BY 4.0) et « Lo_poly_Spaceship_01 » de Liz Reddington (CC BY 3.0).
- Logos LinkedIn, GitHub et X : [Simple Icons](https://simpleicons.org) (CC0 1.0). Les marques restent la propriété de leurs détenteurs.
