# Application Aligneurs 3D

Application interne de cabinet dentaire pour visualiser en 3D les scans
intra-oraux (3Shape) des patients suivis en orthodontie/aligneurs.

## Fonctionnalités

- **Liste des patients** avec recherche et filtre par cabinet (`/patients`)
- **Ajout d'un patient** (`/ajouter-patient`), enregistré localement
- **Fiche patient** (`/patients/[id]`) avec import d'un dossier 3Shape
  (fichiers STL, JSON et textures) et affichage automatique des arcades
  maxillaire et mandibulaire en 3D
- Visionneuse 3D : rotation, zoom, déplacement (pan), bascule entre arcade
  supérieure / inférieure / les deux, réinitialisation de la vue, export
  vidéo de la simulation
- Toutes les données (patients + scans 3D) sont enregistrées **uniquement
  sur cet appareil** — patients en `localStorage`, fichiers 3D en
  IndexedDB. Aucune donnée n'est envoyée à un serveur.

## Démarrer

```bash
npm install
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000).

## Structure

- `app/` — pages Next.js (App Router)
- `components/` — composants d'interface partagés (navigation, badges,
  boîtes de dialogue…)
- `lib/` — logique métier : `patients.ts` (stockage local des patients),
  `db.ts` (stockage IndexedDB des scans 3D), `threeshape.ts` (analyse d'un
  dossier 3Shape importé), `types.ts`, `format.ts`
- `types/global.d.ts` — augmentation TypeScript pour l'attribut DOM
  `webkitdirectory` (sélection de dossier)

## Stack technique

Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 4,
Three.js via `@react-three/fiber` et `@react-three/drei`.
