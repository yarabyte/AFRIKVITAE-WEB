# W02 — Authentification (Better Auth, web + mobile)

**Phase A** · Prérequis : W01 · Joindre : `@design/stitch/07-inscription-verification-email.html`, `@design/stitch/13-connexion.html`, `@.cursor/rules/30-securite-donnees.mdc`

---

Mets en place l'authentification d'AFRIKVITAE avec **Better Auth**, utilisable à la fois par le site Next.js (cookies) et par l'app Expo (dépôt séparé, via les plugins `expo` et `bearer`). Consulte la documentation à jour de Better Auth (installation Next.js, adaptateur Prisma, plugins `emailOTP`, `bearer`, `expo`) avant d'écrire le code.

## Tâches

1. `src/server/auth/auth.ts` : instance Better Auth avec adaptateur Prisma, `emailAndPassword` activé (`requireEmailVerification: true`, longueur min 8 + règle « au moins 1 chiffre » par validation personnalisée), plugin **`emailOTP`** (code 6 chiffres, expiration 10 min, 5 tentatives) utilisé pour : vérification d'e-mail à l'inscription (maquette 07 « Code de vérification e-mail », renvoi après 45 s) et mot de passe oublié par code. Plugins `bearer` et `expo`. `trustedOrigins` : `APP_URL` + `${MOBILE_APP_SCHEME}://` + `exp://` en dev.
2. Champs additionnels de l'utilisateur exposés dans la session : `role`, `status`, `locale`. À l'inscription, le client envoie `intendedRole: "CANDIDATE" | "RECRUITER"` ; le rôle n'est **jamais** `MODERATOR/ADMIN/SUPER_ADMIN` depuis l'inscription publique (hook `before` qui le refuse).
3. Hook après vérification de l'e-mail : crée la notification « Inscription confirmée » et l'e-mail de bienvenue.
4. Route `src/app/api/auth/[...all]/route.ts`.
5. Helpers serveur `src/server/auth/viewer.ts` :
   - `getViewer(request?)` → `{ user, session, role, organizationId?, candidateProfileId? } | null`, accepte cookie **ou** `Authorization: Bearer`.
   - `requireViewer({ roles?, allowUnverified? })` qui lève les erreurs typées `UNAUTHENTICATED`, `EMAIL_NOT_VERIFIED`, `FORBIDDEN`, `ACCOUNT_SUSPENDED`.
6. E-mails React Email (fr) dans `src/emails/` : code de vérification, code de réinitialisation, bienvenue candidat, bienvenue recruteur, alerte de sécurité « nouvelle connexion » ; service `src/server/notifications/mailer.ts` (Nodemailer). Couleurs et logo du design system. Prévisualisation : `pnpm email:dev`.
7. Endpoint `POST /api/v1/onboarding/role` (après vérification) : crée `CandidateProfile` (avec `primaryDomainId` choisi à l'inscription, maquette 07) ou `Organization` + `OrganizationMember OWNER` + abonnement gratuit `RECRUITER_DISCOVERY`. Idempotent.
8. `GET /api/v1/me` selon `docs/api-v1-endpoints.md` (utilisateur, rôle, résumé profil/organisation, entitlements de base, nombre de notifications non lues).
9. Rate limiting Better Auth activé (connexion : 5 essais / 15 min / IP+e-mail).
10. Connexion Apple/Google : **pas en V1** (CDC « option future »). Prévois la config commentée et un flag `features.socialLogin = false` renvoyé par `/me` pour que les apps masquent ou grisent les boutons de la maquette 13.
11. Ajoute ces routes au registre OpenAPI s'il existe déjà, sinon note-le pour W03.

## Tests (Vitest, base de test)

- Inscription → OTP envoyé (capturer l'e-mail via un transport de test) → vérification → onboarding candidat → `/me` renvoie le bon rôle.
- Mot de passe sans chiffre refusé avec `VALIDATION_ERROR` et message français.
- Tentative d'inscription avec `intendedRole: "ADMIN"` refusée.
- Appel `/api/v1/me` avec un bearer token obtenu à la connexion → 200 ; sans token → 401.
- Compte `SUSPENDED` → 403 `ACCOUNT_SUSPENDED`.

## Critères d'acceptation

- Parcours complet testable en local avec Mailpit.
- Documentation `docs/auth.md` : flux web, flux mobile (ce que l'app Expo doit appeler, dans l'ordre), chemins exacts des endpoints Better Auth exposés par la version installée. Mets à jour la section Auth de `docs/api-v1-endpoints.md` avec ces chemins réels.

Commit : `feat(auth): add better-auth with email otp, bearer and expo support`
