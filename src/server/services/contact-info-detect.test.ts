import { describe, expect, it } from "vitest";

import { detectsContactInfo } from "@/server/services/contact-info-detect";

describe("detectsContactInfo", () => {
  it("détecte un e-mail", () => {
    expect(detectsContactInfo("Contactez-moi à amina@exemple.cm")).toBe(true);
  });

  it("détecte un téléphone camerounais", () => {
    expect(detectsContactInfo("Mon numéro : +237 6 99 88 77 66")).toBe(true);
  });

  it("ignore un message sans coordonnées", () => {
    expect(
      detectsContactInfo(
        "Bonjour, votre profil nous intéresse pour un poste de data engineer à Douala.",
      ),
    ).toBe(false);
  });
});
