import { sintomaPorId } from "./catalogo.ts";
import { pontosPBAC, type Registro } from "./ciclos.ts";

/**
 * Diário em HL7 FHIR R4: um Bundle "collection" com uma Observation por sintoma e por dia,
 * codificada em HPO, e o fluxo menstrual em LOINC. Sem Patient e sem identificação: a pessoa
 * decide para quem entregar o arquivo. É exportação simples, sem perfil da RNDS.
 */

export const SISTEMA_HPO = "http://human-phenotype-ontology.org";
const SNOMED = "http://snomed.info/sct";
const LOINC = "http://loinc.org";

const INTENSIDADE: Record<number, { code: string; display: string }> = {
  1: { code: "255604002", display: "Mild" },
  2: { code: "6736007", display: "Moderate" },
  3: { code: "24484000", display: "Severe" },
};
const FLUXO = ["Nenhum", "Escape", "Leve", "Moderado", "Intenso"];

type Recurso = Record<string, unknown>;

function observacao(data: string, code: Recurso, valor: Recurso, categoria = "survey"): Recurso {
  return {
    resourceType: "Observation",
    status: "final",
    category: [
      {
        coding: [{ system: "http://terminology.hl7.org/CodeSystem/observation-category", code: categoria }],
      },
    ],
    code,
    effectiveDateTime: data,
    ...valor,
  };
}

export function diarioEmFhir(registros: Registro[], agora = new Date(), uuid: () => string = () => crypto.randomUUID()): Recurso {
  const recursos: Recurso[] = [];
  for (const r of [...registros].sort((a, b) => a.data.localeCompare(b.data))) {
    if (r.fluxo > 0) {
      recursos.push(
        observacao(
          r.data,
          { coding: [{ system: LOINC, code: "49033-4", display: "Menstrual flow" }], text: "Fluxo menstrual" },
          { valueString: FLUXO[r.fluxo] ?? String(r.fluxo) },
        ),
      );
    }
    if (r.pbac) {
      recursos.push(
        observacao(r.data, { text: "Escala PBAC (pontos no dia)" }, { valueInteger: pontosPBAC(r.pbac) }),
      );
    }
    for (const [id, nivel] of Object.entries(r.sintomas)) {
      const s = sintomaPorId.get(id);
      if (!s || !nivel) continue;
      const sev = INTENSIDADE[Math.min(3, nivel)];
      recursos.push(
        observacao(
          r.data,
          { coding: [{ system: SISTEMA_HPO, code: s.hpo, display: s.tecnico }], text: s.nome },
          { valueCodeableConcept: { coding: [{ system: SNOMED, ...sev }], text: ["", "Leve", "Moderado", "Forte"][Math.min(3, nivel)] } },
        ),
      );
    }
  }
  return {
    resourceType: "Bundle",
    type: "collection",
    timestamp: agora.toISOString(),
    meta: { tag: [{ display: "Exportado pelo app Não É Só TPM (diário da própria pessoa)" }] },
    entry: recursos.map((resource) => ({ fullUrl: `urn:uuid:${uuid()}`, resource })),
  };
}
