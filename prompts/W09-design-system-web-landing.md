# W09 — Design system web, layouts et landing publique

**Phase C (web + admin)** · Prérequis : W08 · Joindre : `@design/tokens.json`, `@design/design-system.md`, `@design/stitch/01-accueil-choix-profil.html`, `@design/logo-afrikvitae.png`, `@.cursor/rules/40-ui-web.mdc`

---

Pose le design system web à partir des tokens, puis construis la landing publique.

## Tâches

1. **Tokens** : script `pnpm tokens:build` qui lit `design/tokens.json` et génère `src/app/theme.css` (bloc `@theme` Tailwind v4 pour clair + variables `.dark`). Importé par `globals.css`. Mappe les variables shadcn sur ces tokens. Polices via `next/font/google` (Red Hat Text, Radio Canada Big, Spline Sans Mono) exposées en `--font-heading`, `--font-sans`, `--font-mono`.
2. **shadcn/ui** initialisé ; ajoute : button, input, textarea, select, checkbox, switch, radio-group, label, form, card, badge, avatar, tabs, dialog, sheet, drawer, dropdown-menu, popover, command, toast (sonner), skeleton, table, pagination, progress, separator, tooltip, alert, breadcrumb, sidebar. Variantes de `Button` alignées sur la maquette (primaire bleu, secondaire contour, « premium » or réservé aux CTA d'abonnement, rayon `md` 12 px). Variantes `Badge` : `domain` (« 01 · BTP »), `available` (vert), `notice` (or), `verified`, `premium`, `confidential`, statuts de candidature.
3. **Composants métier** `src/components/afrikvitae/` : `Logo` (déclinaisons horizontale, icône, version claire/sombre à partir de `logo-afrikvitae.png` → convertis en SVG optimisé si possible, sinon PNG via `next/image`), `TalentCard`, `OfferCard`, `MatchScore` (« 94 % match »), `AvailabilityBadge`, `CompletenessCard`, `StatTile`, `PriceTag` (`formatXAF`), `EmptyState`, `QuotaBanner` (« Offre Découverte · 3/5 vues restantes » + CTA Premium), `PremiumLock` (bloc flouté + CTA). Page interne `/dev/ui` (dev uniquement) qui montre tous les composants en clair et sombre.
4. **Layouts** : `PublicLayout` (en-tête logo + « Offres » + « Recruteurs » + « Se connecter » + « Créer un compte », pied de page légal), `CandidateLayout` et `RecruiterLayout` (barre latérale desktop / barre basse mobile, entrées de la règle UI, avatar, cloche de notifications avec compteur), `AdminLayout` (sidebar shadcn).
5. **Landing** `/` reprenant la maquette 01 en version web : héros « Les expertises africaines à portée de main » + sous-titre, deux cartes de choix « Candidat / Expert · Gratuit » et « Recruteur · Découverte » menant à l'inscription avec le rôle pré-sélectionné, section des 8 domaines, section « Comment ça marche » (3 étapes candidat / 3 étapes recruteur, tirées des parcours CDC §16-17), aperçu des dernières offres publiques (`listPublicOffers`), section tarifs (lus depuis `Plan`, avec la mention de non-garantie), principes de confiance (CDC §36), liens de téléchargement App Store / Google Play (placeholders configurables), FAQ.
6. Pages : `/offres` (liste publique filtrable) et `/offres/[id]` (détail + « Postuler » → connexion), `/tarifs`, `/mentions-legales`, `/confidentialite`, `/cgu` (contenu provisoire clairement marqué « à valider juridiquement »).
7. SEO : métadonnées, Open Graph (image générée), `sitemap.ts` (offres publiques), `robots.ts`, données structurées `JobPosting` sur les offres publiques.
8. i18n : next-intl, messages `fr` complets, `en` structure identique (traductions à compléter, clé = texte fr en attendant).

## Critères d'acceptation

- Lighthouse mobile landing : Performance ≥ 90, Accessibilité ≥ 95, SEO ≥ 95.
- Aucun hexadécimal dans `src/components` (règle ESLint `no-restricted-syntax` ou test grep).
- Mode sombre fonctionnel sur `/dev/ui`.

Commit : `feat(web): design system, layouts and public landing`
