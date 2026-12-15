# Authentification AFRIKVITAE

Better Auth **1.7.x** — cookies (web Next.js) et Bearer (app Expo). Base URL auth : `{APP_URL}/api/auth`.

## Principes

- Inscription e-mail + mot de passe (≥ 8 caractères dont 1 chiffre).
- Vérification e-mail obligatoire via **OTP à 6 chiffres** (10 min, 5 essais, renvoi ≥ 45 s).
- Mot de passe oublié par OTP (pas de lien).
- Rôles publics à l'inscription : `CANDIDATE` | `RECRUITER` uniquement (`intendedRole`).
- Connexion sociale Apple/Google : **désactivée en V1** (`features.socialLogin = false` sur `GET /api/v1/me`).

## Endpoints Better Auth (chemins réels v1.7)

| Méthode | Chemin                                       | Usage                                                                                |
| ------- | -------------------------------------------- | ------------------------------------------------------------------------------------ |
| POST    | `/api/auth/sign-up/email`                    | Inscription (`email`, `password`, `name`, `intendedRole`)                            |
| POST    | `/api/auth/email-otp/send-verification-otp`  | Renvoi OTP (`email`, `type`: `email-verification` \| `forget-password` \| `sign-in`) |
| POST    | `/api/auth/email-otp/verify-email`           | Vérifier l'e-mail (`email`, `otp`)                                                   |
| POST    | `/api/auth/sign-in/email`                    | Connexion                                                                            |
| POST    | `/api/auth/sign-out`                         | Déconnexion                                                                          |
| POST    | `/api/auth/forget-password/email-otp`        | Demander un OTP de reset (`email`)                                                   |
| POST    | `/api/auth/email-otp/request-password-reset` | Alias reset OTP                                                                      |
| POST    | `/api/auth/email-otp/reset-password`         | Nouveau mot de passe (`email`, `otp`, `password`)                                    |
| GET     | `/api/auth/get-session`                      | Session courante                                                                     |

Le plugin `bearer` expose le jeton de session dans l'en-tête de réponse `set-auth-token` après connexion / vérification (à stocker côté mobile).

## Flux web (cookies)

1. `POST /api/auth/sign-up/email` avec `intendedRole: "CANDIDATE" | "RECRUITER"`.
2. L'utilisateur saisit le code reçu par e-mail → `POST /api/auth/email-otp/verify-email`.
3. Session cookie créée (`autoSignInAfterVerification`).
4. `POST /api/v1/onboarding/role` :
   - candidat : `{ role: "CANDIDATE", primaryDomainId }`
   - recruteur : `{ role: "RECRUITER", organizationName }`
5. Navigation espace candidat / recruteur ; `GET /api/v1/me` pour l'état.

Connexion : `POST /api/auth/sign-in/email` → cookie. Rate limit : 5 essais / 15 min / IP.

## Flux mobile Expo (Bearer)

Ordre attendu côté `mobile-afrikvitae` :

1. Client Better Auth avec plugins `expoClient`, `emailOTPClient`, et stockage SecureStore.
2. `signUp.email({ email, password, name, intendedRole })`.
3. Écran OTP → `emailOtp.verifyEmail({ email, otp })`.
4. Lire `set-auth-token` (ou `token` de la réponse) → SecureStore.
5. `POST {APP_URL}/api/v1/onboarding/role` avec `Authorization: Bearer <token>` et `X-Client: mobile`.
6. Appels API v1 suivants avec le même Bearer.
7. Connexion ultérieure : `signIn.email` → rafraîchir le Bearer.

Deep links : `trustedOrigins` inclut `APP_URL`, `{MOBILE_APP_SCHEME}://` et `exp://` (dev).

## API applicative liée

| Méthode | Route                     | Auth                                          | Notes                                                |
| ------- | ------------------------- | --------------------------------------------- | ---------------------------------------------------- |
| GET     | `/api/v1/me`              | cookie ou Bearer ; e-mail non vérifié accepté | Profil, entitlements de base, `features.socialLogin` |
| POST    | `/api/v1/onboarding/role` | cookie ou Bearer ; e-mail **vérifié**         | Idempotent                                           |

OpenAPI complet de ces routes : W03 (`defineRoute`).

## E-mails

Gabarits React Email (`src/emails/`) : OTP vérification, OTP reset, bienvenue candidat, bienvenue recruteur, alerte nouvelle connexion.

Envoi via **Resend** si `RESEND_API_KEY` est défini ; sinon **SMTP** (hébergeur `afrikvitae.com:465`, ou Mailpit `localhost:1025` en local/e2e). Prévisualisation des gabarits : `pnpm email:dev`.

## Fichiers clés

- `src/server/auth/auth.ts` — instance Better Auth
- `src/server/auth/viewer.ts` — `getViewer` / `requireViewer`
- `src/app/api/auth/[...all]/route.ts` — handler Next.js
- `src/server/notifications/mailer.ts` — Resend (+ SMTP de secours)
