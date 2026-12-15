/** Règle mot de passe AFRIKVITAE (maquette 07) : ≥ 8 caractères dont 1 chiffre. */

export const PASSWORD_POLICY_MESSAGE =
  "Le mot de passe doit contenir au moins 8 caractères dont 1 chiffre.";

export const PASSWORD_POLICY_HINT = "Minimum 8 caractères dont 1 chiffre";

export function isPasswordValid(password: string): boolean {
  return password.length >= 8 && /\d/.test(password);
}
