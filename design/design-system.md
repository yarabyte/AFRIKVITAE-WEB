---
name: "AFRIKVITAE — Savoir-Faire & Ambition"
description: "Système de design mobile natif pour AFRIKVITAE, plateforme de mise en relation des expertises africaines et des recruteurs."
---

## Overview

AFRIKVITAE incarne l'excellence professionnelle africaine : ancrée dans ses racines, ouverte sur le monde et résolument moderne. L'interface s'adresse à deux publics complémentaires — les **Candidats / Experts** (ingénieurs, cadres, consultants, spécialistes IT, BTP, Finance, Santé, Énergie) et les **Recruteurs** (entreprises, cabinets, donneurs d'ordre au Cameroun et à l'international).

Le style visuel adopte une approche **Corporate / Modern** épurée et chaleureuse, inspirée des meilleurs standards natifs iOS et Android : fonds lumineux et respirants, hiérarchie typographique nette, cartes structurées par des couches tonales douces et touches d'or ambré et de vert végétal issues du logo officiel AfrikVitae. L'interface doit inspirer **confiance, clarté et valorisation immédiate des compétences**.

## Colors

La palette s'articule autour des trois couleurs identitaires du logo AfrikVitae : le **Bleu Royal** (`#1459D9`) qui exprime la fiabilité et l'expertise, l'**Or Ambré** (`#E59F22`) qui incarne la valeur humaine et les racines, et le **Vert Vitalité** (`#239646`) qui symbolise la croissance et la disponibilité.

- **Primary :** Bleu profond accessible (`#0042AD`) pour les actions principales, la navigation active et les titres d'ancrage, accompagné du `primary-container` (`#1459D9`) fidèle au logo.
- **Secondary :** Or ambré chaleureux (`#815600` pour le texte/icônes accessibles, `#FCB337` en conteneur) réservé aux statuts Premium, badges de mise en avant et accents identitaires.
- **Tertiary :** Vert croissance (`#005722` et `#00722F`) utilisé exclusivement pour les indicateurs de disponibilité immédiate, profils vérifiés et confirmations positives.
- **Surfaces :** Mode clair par défaut sur fond `#FAF8FF` avec cartes blanches `#FFFFFF` (`surface-container-lowest`) et conteneurs gris-lavande subtils (`#F3F3FE` à `#E1E2ED`).

```yaml
colors:
  brand-blue: "#1459D9"
  brand-gold: "#E59F22"
  brand-green: "#239646"
  light:
    primary: "#0042AD"
    on-primary: "#FFFFFF"
    primary-container: "#1459D9"
    on-primary-container: "#D6DEFF"
    secondary: "#815600"
    on-secondary: "#FFFFFF"
    secondary-container: "#FCB337"
    on-secondary-container: "#6C4700"
    tertiary: "#005722"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#00722F"
    on-tertiary-container: "#89F699"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FAF8FF"
    on-background: "#191B23"
    surface: "#FAF8FF"
    surface-dim: "#D9D9E4"
    surface-bright: "#FAF8FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F3F3FE"
    surface-container: "#EDEDF8"
    surface-container-high: "#E7E7F2"
    surface-container-highest: "#E1E2ED"
    on-surface: "#191B23"
    surface-variant: "#DFE2F3"
    on-surface-variant: "#434654"
    outline: "#737686"
    outline-variant: "#C3C6D7"
    inverse-surface: "#2E3038"
    inverse-on-surface: "#F0F0FB"
    inverse-primary: "#B3C5FF"
  dark:
    primary: "#B3C5FF"
    on-primary: "#002B75"
    primary-container: "#1459D9"
    on-primary-container: "#D6DEFF"
    secondary: "#FFBA4A"
    on-secondary: "#442B00"
    secondary-container: "#CA8900"
    on-secondary-container: "#422A00"
    tertiary: "#70DD83"
    on-tertiary: "#003914"
    tertiary-container: "#00722F"
    on-tertiary-container: "#89F699"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#11131B"
    on-background: "#E1E2ED"
    surface: "#11131B"
    surface-dim: "#11131B"
    surface-bright: "#373941"
    surface-container-lowest: "#0C0E15"
    surface-container-low: "#191B23"
    surface-container: "#1D1F27"
    surface-container-high: "#282A32"
    surface-container-highest: "#32343D"
    on-surface: "#E1E2ED"
    surface-variant: "#434654"
    on-surface-variant: "#C3C6D7"
    outline: "#8D90A0"
    outline-variant: "#434654"
    inverse-surface: "#E1E2ED"
    inverse-on-surface: "#2E3038"
    inverse-primary: "#0754D5"
```

## Typography

La typographie associe **Red Hat Text** pour les titres et en-têtes (géométrique, précise et affirmée), **Radio Canada Big** pour les corps de texte et labels d'interface (excellente lisibilité sur mobile) et **Spline Sans Mono** pour les montants en FCFA, codes de domaine et métriques tabulaires.

Sur mobile (`390px`), tous les niveaux de titre utilisent les variantes `-mobile` lorsque présentes (`display-lg-mobile`, `headline-lg-mobile`) afin de préserver l'équilibre des lignes et d'éviter tout débordement.

```yaml
typography:
  display-lg:
    fontFamily: "Red Hat Text"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Red Hat Text"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Red Hat Text"
    fontSize: 34px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Red Hat Text"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.15px
  headline-md:
    fontFamily: "Red Hat Text"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Red Hat Text"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Red Hat Text"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Radio Canada Big"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Radio Canada Big"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Radio Canada Big"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Radio Canada Big"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Radio Canada Big"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Radio Canada Big"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

L'application mobile est conçue sur une largeur cible de **390px** (iOS/Android natif) avec des marges latérales constantes de `20px` (`page-margin`) et une grille fluide basée sur un pas strict de **4px / 8px**. Les cartes et listes utilisent `gap-3` (`12px`) ou `gap-4` (`16px`) plutôt que des marges externes. Les barres de navigation inférieures fixes (Tab Bar à 4 ou 5 entrées) réservent un espace de dégagement suffisant (`pb-24`) en bas du contenu scrollable.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 20px
```

## Elevation & Depth

La hiérarchie visuelle repose principalement sur les **couches tonales** : le fond de page (`surface` `#FAF8FF`) accueille des cartes blanches (`surface-container-lowest` `#FFFFFF`) délimitées par une bordure subtile (`outline-variant` `#C3C6D7` à faible contraste) et une ombre ambiante très légère. Les éléments secondaires (barres de recherche, tags de compétences, métriques) reposent sur `surface-container-low` (`#F3F3FE`). Aucun flou glassmorphique excessif ni ombre lourde.

## Shapes

Le langage de formes privilégie des arrondis généreux et accueillants : `16px` (`lg`) pour les cartes principales et bannières, `12px` (`md`) pour les champs de saisie et boutons principaux, et `9999px` (`full`) pour les badges de domaine, statuts de disponibilité et avatars.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Les transitions sont vives, fluides et discrètes, reflétant la réactivité d'une application native iOS/Android. Les retours de pression sur boutons et cartes s'exécutent en `100ms`, tandis que les tiroirs de filtres et modales de paiement entrent en `250ms` avec une décélération douce. Aucune animation décorative en boucle.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Langue & Ton :** Français professionnel, chaleureux, clair et direct. Éviter le jargon technique superflu et les promesses exagérées (conformément aux principes de confiance : l'abonnement Premium ne garantit ni entretien ni recrutement).
- **Casse :** Casse de phrase (_Sentence case_) pour les titres, boutons et onglets (« Compléter mon profil », « Passer à Premium », « Contacter ce talent »).
- **Libellés d'action :** Toujours orientés verbe d'action + résultat (« Postuler maintenant », « Débloquer le profil complet », « Payer 30 000 FCFA »).
- **Formats & Devises :** Montants en `FCFA` avec espace insécable et police `mono-md` (`tabular-nums`), ex. `2 500 FCFA / mois`, `30 000 FCFA`. Localisations au format `Ville, Pays` (ex. `Douala, Cameroun`, `Yaoundé, Cameroun`, `Abidjan, Côte d'Ivoire`).
- **Do's and Don'ts :**
  - **Do :** Toujours indiquer clairement le niveau de visibilité (profil vérifié, accès limité gratuit vs complet Premium) et respecter les consentements du candidat.
  - **Don't :** Ne jamais afficher de numéro de téléphone ou d'e-mail personnel sur une fiche candidat en mode Recruteur Gratuit ou avant autorisation ; ne jamais utiliser de Lorem Ipsum ni d'emojis comme icônes.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
