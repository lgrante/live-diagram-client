# Règles de couleur pour une application web ergonomique, accessible et agréable à utiliser

> Objectif : définir un système de couleurs mesurable, cohérent et accessible couvrant **palette**, **contrastes**, **états**, **thèmes** (clair/sombre) et **dataviz**.

---

## 1) Principes directeurs

- **Prioriser la lisibilité** : le texte prime sur la marque. Contrastes avant « look ».
- **Sémantique > pigment** : manipulez des **rôles** (ex : `--bg-surface`, `--text-primary`, `--accent`) plutôt que des hex codes éparpillés.
- **Cohérence** : une palette, des règles d’assignation, peu d’exceptions.
- **Accessibilité** : ne jamais encoder une information **uniquement** par la couleur.
- **Évolutif** : prévoir le thème sombre, high-contrast et l’internationalisation.

---

## 2) Architecture du système de couleur

- **Palette de base** (brut, indépendante du contexte) : neutres, accent/brand, états (succès, info, alerte, danger).
- **Échelle de tons** : 50 → 900 (ou 0 → 1000) avec une **progression régulière de luminosité**.
- **Tokens sémantiques** : mappent la palette à des rôles d’UI (surface, texte, bordure, accent, focus, etc.).

```css
/* 2.1 — Déclarer des couleurs de base (fallback hex) */
:root {
  /* Neutres */
  --gray-50:  #f9fafb; --gray-100: #f3f4f6; --gray-200: #e5e7eb; --gray-300: #d1d5db;
  --gray-400: #9ca3af; --gray-500: #6b7280; --gray-600: #4b5563; --gray-700: #374151;
  --gray-800: #1f2937; --gray-900: #111827;
  /* Marque */
  --brand-400: #60a5fa; --brand-500: #3b82f6; --brand-600: #2563eb; --brand-700: #1d4ed8;
  /* États */
  --success-500: #16a34a; --info-500: #0ea5e9; --warning-500: #f59e0b; --danger-500: #ef4444;
}

/* 2.2 — Sur navigateurs modernes, raffiner avec OKLCH (meilleure perception) */
@supports (color: oklch(0% 0 0)) {
  :root {
    --brand-500: oklch(61% 0.175 255); /* bleu vif mais lisible */
    --brand-600: color-mix(in oklab, var(--brand-500), black 12%);
    --brand-400: color-mix(in oklab, var(--brand-500), white 12%);
  }
}

/* 2.3 — Tokens sémantiques */
:root {
  color-scheme: light dark; /* annonce les thèmes au navigateur */
  /* Surfaces */
  --bg-body: var(--gray-50);
  --bg-surface: #fff;
  --bg-muted: var(--gray-100);
  /* Texte */
  --text-primary: var(--gray-900);
  --text-secondary: var(--gray-600);
  --text-inverted: #fff;
  /* Bordures & séparateurs */
  --border-subtle: var(--gray-200);
  --border-strong: var(--gray-300);
  /* Accent & états */
  --accent: var(--brand-600);
  --accent-contrast: #fff;
  --success: var(--success-500);
  --info: var(--info-500);
  --warning: var(--warning-500);
  --danger: var(--danger-500);
  --focus-ring: var(--brand-500);
}

/***** Thème sombre *****/
.theme-dark {
  --bg-body: var(--gray-900);
  --bg-surface: var(--gray-800);
  --bg-muted: var(--gray-700);
  --text-primary: var(--gray-50);
  --text-secondary: var(--gray-300);
  --border-subtle: color-mix(in oklab, var(--gray-800), white 12%);
  --border-strong: color-mix(in oklab, var(--gray-800), white 22%);
  --accent: var(--brand-400);
  --accent-contrast: #0b1020; /* texte sombre sur accent clair */
}
```

---

## 3) Contrastes (WCAG) à respecter

- **Texte normal** : contraste **≥ 4.5:1** entre texte et fond.
- **Texte large** (≥ 24 px normal **ou** ≥ 18.66 px gras ≈ 14 pt gras) : **≥ 3:1**.
- **Éléments non textuels** (icônes, bordures, composants, focus) : **≥ 3:1** avec l’arrière-plan.
- **États de focus** : anneau visible (≥ 2 px) **et** contraste **≥ 3:1** avec le fond.
- **Indications de statut** : si sur aplat coloré, assurez **4.5:1** pour le texte/les icônes.
- **Composants désactivés** : moins stricts, mais visez **3:1** si possible.

> Astuce : augmentez la **différence de luminance** (pas seulement la teinte). En clair/sombre, ajustez la **clarté** avant la saturation.

---

## 4) États et interactions

- **Repos** → **Survol (hover)** → **Actif (pressed)** → **Focus** → **Désactivé**.
- Variez **luminance** et **bordures/ombres** avant de saturer.
- Ne comptez jamais sur la couleur seule : ajoutez **soulignement** (liens), **icône** (statuts), **motif** (barres), **texte**.

```css
.button-primary {
  color: var(--accent-contrast);
  background: var(--accent);
  border: 1px solid color-mix(in oklab, var(--accent), black 20%);
}
.button-primary:hover   { background: color-mix(in oklab, var(--accent), white 8%); }
.button-primary:active  { background: color-mix(in oklab, var(--accent), black 12%); }
.button-primary:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }
.button-primary:disabled { opacity: .55; cursor: not-allowed; }

.link { color: var(--accent); text-decoration: underline; }
.link:hover { text-decoration-thickness: .14em; }
```

---

## 5) Surfaces, hiérarchie et élévation

- **Surface par défaut** : `--bg-surface`; **corps** : `--bg-body`; **muted** : listes, sidebars.
- Utilisez la **couleur** pour appuyer l’élévation : surface + bordure subtile + ombre légère.
- En **thème sombre**, augmentez la **luminance** (éclaircissez) pour surélever, évitez d’augmenter la saturation.

```css
.card {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
}
.card--elevated {
  background: color-mix(in oklab, var(--bg-surface), white 6%);
  border-color: var(--border-strong);
}
```

---

## 6) Thèmes clair/sombre et préférences système

- Offrez **au moins** clair & sombre. Par défaut : suivez `prefers-color-scheme` + option manuelle.
- Déclarez `color-scheme: light dark;` pour améliorer scrollbars, champs, etc.
- Ajustez les **contrastes** dans chaque thème ; ne copiez pas les mêmes hex.

```css
@media (prefers-color-scheme: dark) {
  :root { /* ou .theme-dark */ }
}
```

---

## 7) Statuts (sémantique)

- **Succès** : vert accessible, texte `--text-inverted` si fond saturé.
- **Info** : bleu (ou accent) non ambigu.
- **Alerte** : jaune/orange avec texte sombre **≥ 4.5:1**.
- **Danger** : rouge; ajoutez icône/label (« Erreur »), surtout pour daltonismes.

```css
.alert {
  --tone: var(--info);
  background: color-mix(in oklab, var(--tone), white 90%);
  border: 1px solid color-mix(in oklab, var(--tone), black 10%);
  color: var(--text-primary);
}
.alert--success { --tone: var(--success); }
.alert--warning { --tone: var(--warning); }
.alert--danger  { --tone: var(--danger);  }
```

---

## 8) Dataviz (graphiques & cartes)

- **Catégoriel** (3–10 séries) : couleurs **distantes en teinte** et **distinctes en luminance**. Évitez rouge/vert en opposition directe.
- **Séquentiel** (valeurs ordonnées) : une seule teinte, **luminance monotone** du clair→foncé.
- **Divergent** (écart à un centre) : deux teintes opposées et un **neutre central**.
- Ajoutez toujours un **code secondaire** : motifs/pointillés, icônes, **labels directs** sur lignes/barres.
- **Accessibilité** : testez au moins **protanopie/deutéranopie** (simulations) et visez des contrastes **≥ 3:1** entre séries adjacentes.

---

## 9) Internationalisation & environnements spéciaux

- **High Contrast / forced-colors** : supportez `@media (forced-colors: active)` → utilisez `currentColor`, bords visibles.
- **Impression** : vérifiez des palettes **lisibles en niveaux de gris** (luminance).
- **Cultural fit** : évitez d’associer des couleurs à des significations « universelles » sans texte (ex : rouge ≠ toujours négatif).

```css
@media (forced-colors: active) {
  * { forced-color-adjust: auto; }
  .button-primary { border: 1px solid currentColor; }
  .focus-ring { outline: 2px solid CanvasText; }
}
```

---

## 10) À faire / À éviter

**À faire**

- Définir **une palette** + **tokens sémantiques** et n’utiliser que ces variables.
- Mesurer systématiquement les **contrastes** (AA par défaut).
- Prévoir **thème sombre**, **focus visible**, et **états** (hover/active/disabled).
- Pour la dataviz : préférer **labels directs** et variantes de **luminance**.

**À éviter**

- Multiplier les hex « ad hoc » dans le CSS.
- Encodage d’une info **uniquement** par la couleur.
- Texte sur aplat saturé **sans** vérifier 4.5:1.
- Réutiliser les **couleurs de marque** pour tous les statuts.

---

## 11) Motifs réutilisables

```css
/* Boutons */
.button { color: var(--text-primary); background: var(--bg-muted); border: 1px solid var(--border-subtle); }
.button--primary { color: var(--accent-contrast); background: var(--accent); border-color: color-mix(in oklab, var(--accent), black 20%); }
.button--ghost { background: transparent; border-color: transparent; color: var(--accent); }

/* Champs */
.input { background: var(--bg-surface); color: var(--text-primary); border: 1px solid var(--border-subtle); }
.input:focus { outline: 2px solid var(--focus-ring); outline-offset: 2px; }

/* Badges */
.badge { color: var(--accent-contrast); background: var(--accent); }
.badge--neutral { color: var(--text-primary); background: var(--bg-muted); }

/* Liens */
:where(a) { color: var(--accent); text-decoration: underline; text-underline-offset: .15em; }
```

---

## 12) Checklist d’audit (rapide)

-

---

## 13) Résumé en une phrase

➡️ **Construisez une palette mesurée, mappez-la à des tokens sémantiques, garantissez les contrastes AA (mini), et déclinez des états/thèmes sans jamais coder l’information uniquement par la couleur.**

