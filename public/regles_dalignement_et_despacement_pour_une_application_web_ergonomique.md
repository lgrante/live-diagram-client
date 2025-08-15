# Règles d’alignement et d’espacement pour une application web ergonomique, accessible et agréable à utiliser

> Objectif : fournir des règles simples, mesurables et cohérentes pour structurer les interfaces (UI) d’une application web autour des **alignements** et des **espaces**.

---

## 1) Principes directeurs

- **Cohérence** : une seule échelle d’espacement et une grille partagée par toute l’app.
- **Hiérarchie visuelle** : l’espace crée le rythme et la priorité (regroupement vs séparation).
- **Lisibilité** : lignes courtes, interlignage généreux, alignements nets.
- **Accessibilité** : espaces suffisants pour les focus, les lecteurs d’écran, les doigts/souris.
- **Simplicité** : moins d’exceptions, plus de motifs réutilisables.

---

## 2) Échelle d’espacement (spacing scale)

Adoptez une échelle **4 ou 8 px** et n’utilisez que ses multiples.

- **Base recommandée** : 8 px → 4/8/12/16/24/32/40/48/64.
- Mappez cette échelle à des **tokens** (variables) :

```css
:root {
  /* Utilisez des unités relatives pour l’accessibilité */
  --space-1: 0.25rem; /* ~4px si base = 16px */
  --space-2: 0.5rem;  /* 8px */
  --space-3: 0.75rem; /* 12px */
  --space-4: 1rem;    /* 16px */
  --space-5: 1.5rem;  /* 24px */
  --space-6: 2rem;    /* 32px */
  --space-7: 2.5rem;  /* 40px */
  --space-8: 3rem;    /* 48px */
}
```

- **Unité** : privilégiez `rem` (scalable) plutôt que `px`.
- **Règle d’or** : pas de “magic numbers” ; tout espacement vient de la scale.

---

## 3) Types d’espaces

- **Intra-composant (padding)** : respiration interne d’un bouton, d’une carte, d’un champ.
- **Inter-composants (margin/gap)** : distance entre cartes, entre champs d’un formulaire, entre sections.
- **Structurel (grid/gutter)** : colonnes, gouttières, marges du conteneur.

Utilisez `` avec Flex/Grid pour espacer des éléments d’un même conteneur ; réservez `` à l’espace externe d’un composant (ex : marge basse standard).

---

## 4) Grille et conteneurs

- **Grille 12 colonnes** avec gouttières (gaps) de **16–24 px** selon le breakpoint.
- **Largeurs max** : 640 px (mobile), 768–1024 px (tablette), 1200–1440 px (desktop) selon votre produit.
- **Padding latéral du conteneur** : 16 px (mobile), 24 px (tablette), 32 px (desktop).
- **Alignements** : alignez les bords des blocs (cartes, formulaires) sur la grille.

```css
.page {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: var(--space-4); /* 16px */
  padding-inline: clamp(1rem, 3vw, 2rem);
  max-width: 1200px;
  margin: 0 auto;
}
```

---

## 5) Alignement du texte et des contenus

- **Texte (langues latines)** : `text-align: start` (gauche). Évitez le **justifié** (espaces irréguliers).
- **Largeur de ligne** : **45–75 caractères** (≈ `45ch–75ch`).
- **Interlignage** : `line-height` **1.4–1.6** pour le corps de texte.
- **Titres** : espace au-dessus inférieur à l’espace en dessous (ex : `margin-block: 0 var(--space-4)`).
- **Nombres** : alignez les chiffres et décimales (OpenType `tabular-nums` quand disponible).
- **Icônes + texte** : alignez sur la **ligne de base** (baseline) du texte ou centre optique.

```css
body { line-height: 1.5; }
.prose { max-width: 65ch; }
.numeric { font-variant-numeric: tabular-nums; }
```

---

## 6) Règles d’alignement des composants

- **Formulaires**
  - Une **colonne** par défaut (plus lisible). Multi-colonnes seulement pour des champs courts et liés.
  - **Labels** alignés à gauche; placez le label **au-dessus** du champ sur mobile.
  - Espaces : label ↔ champ **8–12 px** ; champs entre eux **16–24 px** ; groupes **24–32 px**.
  - Messages d’erreur : **4–8 px** sous le champ, alignés au bord du champ.
- **Listes / tables**
  - Texte à gauche, **nombres à droite**, actions groupées et alignées.
  - Cell padding : **12–16 px** (vertical), **16–24 px** (horizontal).
- **Cartes (cards)**
  - Padding interne **16–24 px**.
  - Espace entre cartes **16–24 px** (grid `gap`).
- **Boutons**
  - Padding vertical **8–12 px**, horizontal **12–16 px**.
  - Espace entre boutons **8–12 px** (horiz.) et **12–16 px** (vert.).

---

## 7) Rythme vertical

- Respectez une **trame 4/8 px** : tous les espacements verticaux sont des multiples.
- **Paragraphes** : espace après paragraphe **0.5–1 ×** l’interligne.
- **Sections** : **2–4 ×** l’espace de base (ex : `var(--space-6)` à `var(--space-8)`).
- **Titres** : diminuez l’espace **au-dessus** (proximité) et augmentez **en dessous** (séparation du contenu suivant).

---

## 8) Ciblage tactile & densité

- **Cibles interactives** ≥ **44–48 px** (hauteur/largeur) avec **≥ 8 px** entre cibles.
- Proposez des **modes de densité** (Confort / Compact) en mappant la scale :
  - Confort : 12–16 px entre éléments.
  - Compact : 8–12 px (jamais en dessous de 8 px pour l’accessibilité).

---

## 9) Internationalisation & RTL

- Utilisez les **propriétés logiques** (`margin-inline`, `padding-inline`, `text-align: start/end`) pour basculer automatiquement en **RTL**.
- N’encodez pas de `left/right` en dur.

```css
.card { padding: var(--space-5); }
.label { text-align: start; }
.field { margin-block-end: var(--space-5); }
```

---

## 10) Accessibilité : règles liées aux espacements

- **Focus visibles** : contour **≥ 2 px** et espace suffisant pour ne pas être rogné.
- **Espacement du texte** : le layout ne doit pas casser si on augmente :
  - interligne à **1.5**,
  - espacement de paragraphe à **≥ 2×** l’interligne,
  - espacement des lettres à **0.12em**, des mots à **0.16em**.
- **Contrast & blancs** : utilisez l’espace pour séparer plutôt que des traits trop nombreux.
- **Zoom** : à **200–400 %**, les alignements et gaps doivent rester cohérents (Flex/Grid + `gap`).

---

## 11) Échelles responsives

- Faites varier certains espaces avec `clamp()` pour s’adapter aux écrans :

```css
.section-space { margin-block: clamp(1.5rem, 3vw, 3rem); }
.container-pad { padding-inline: clamp(1rem, 2vw, 2rem); }
```

- Conservez la **proportion** : petits écrans → densité légère ; grands écrans → plus d’air.

---

## 12) « À faire / À éviter »

**À faire**

- Utiliser une **unique scale** d’espacement et des tokens.
- Aligner textes, champs et composants sur la grille et la **ligne de base**.
- Utiliser `gap` pour les listes / grids, `margin` pour l’espace externe.
- Séparer ce qui n’est pas lié; rapprocher ce qui l’est (proximité).

**À éviter**

- Multiplier les valeurs arbitraires (10, 13, 22 px…).
- Centrer de longs paragraphes.
- Justifier le texte.
- Empiler des micro-espaces (4 px + 2 px + 3 px) au lieu d’un espace unique de la scale.

---

## 13) Exemples de motifs réutilisables

```css
/* Bloc de section */
.section { margin-block: var(--space-7); }
.section > .title { margin-block: 0 var(--space-4); }
.section > .content { display: grid; gap: var(--space-5); }

/* Formulaire */
.form { display: grid; gap: var(--space-5); max-width: 640px; }
.field { display: grid; gap: var(--space-2); }
.error { margin-block-start: var(--space-1); }

/* Grille de cartes */
.cards { display: grid; gap: var(--space-5); grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); }
.card { padding: var(--space-5); }

/* Barre d’actions */
.actions { display: flex; flex-wrap: wrap; gap: var(--space-3); }
```

---

## 14) Checklist d’audit (rapide)

-

---

## 15) Résumé en une phrase

➡️ **Choisissez une unique échelle d’espacement, alignez tout sur une grille et des baselines, utilisez **``**+tokens, et laissez l’espace (pas les lignes) raconter la hiérarchie.**

