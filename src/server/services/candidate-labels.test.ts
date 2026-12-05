import { describe, expect, it } from "vitest";

import { availabilityLabelFr, mobilityScopeLabelFr } from "./candidate-labels";

describe("candidate labels", () => {
  it("libellés de disponibilité", () => {
    expect(availabilityLabelFr("IMMEDIATE")).toBe("Disponible immédiatement");
    expect(availabilityLabelFr("NOTICE")).toBe("Disponible sous préavis");
    expect(availabilityLabelFr("UNAVAILABLE")).toBe("Indisponible");
    expect(availabilityLabelFr("TO_DEFINE")).toBe("Disponibilité à préciser");
  });

  it("libellés de mobilité", () => {
    expect(mobilityScopeLabelFr("LOCAL")).toBe("locale");
    expect(mobilityScopeLabelFr("NATIONAL")).toBe("nationale");
    expect(mobilityScopeLabelFr("AFRICA")).toBe("Afrique");
    expect(mobilityScopeLabelFr("INTERNATIONAL")).toBe("internationale");
  });
});
