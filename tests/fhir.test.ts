import { expect, it } from "vitest";
import { SINTOMAS } from "../src/motor/catalogo.ts";
import { diarioEmFhir, SISTEMA_HPO } from "../src/motor/fhir.ts";

const s = SINTOMAS.find((x) => x.tipo === "diario")!;
let n = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;

it("gera um Bundle FHIR R4 com fluxo em LOINC e sintomas em HPO", () => {
  const b = diarioEmFhir(
    [
      { data: "2026-12-02", fluxo: 0, sintomas: { [s.id]: 3 } },
      { data: "2026-12-01", fluxo: 4, sintomas: { [s.id]: 0 }, pbac: { externo: [0, 0, 2], interno: [0, 0, 0], coagulosPequenos: 0, coagulosGrandes: 0, vazamentos: 0 } },
    ],
    new Date("2026-12-18T12:00:00Z"),
    uuid,
  ) as { resourceType: string; type: string; entry: { fullUrl: string; resource: Record<string, any> }[] };
  expect(b.resourceType).toBe("Bundle");
  expect(b.type).toBe("collection");
  const rs = b.entry.map((e) => e.resource);
  expect(rs.map((r) => r.effectiveDateTime)).toEqual(["2026-12-01", "2026-12-01", "2026-12-02"]); // em ordem, sem sintoma zerado
  expect(rs[0].code.coding[0]).toMatchObject({ system: "http://loinc.org", code: "49033-4" });
  expect(rs[0].valueString).toBe("Intenso");
  expect(rs[1].valueInteger).toBe(40);
  expect(rs[2].code.coding[0]).toMatchObject({ system: SISTEMA_HPO, code: s.hpo });
  expect(rs[2].code.coding[0].code).toMatch(/^HP:\d{7}$/);
  expect(rs[2].valueCodeableConcept.coding[0].code).toBe("24484000");
  expect(b.entry.every((e) => /^urn:uuid:[0-9a-f-]{36}$/.test(e.fullUrl))).toBe(true);
  expect(rs.every((r) => r.resourceType === "Observation" && r.status === "final")).toBe(true);
  expect(JSON.stringify(b)).not.toContain("Patient");
});
