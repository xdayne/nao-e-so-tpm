import { SINTOMAS } from "./catalogo.ts";
import { pontosPBAC, type Registro } from "./ciclos.ts";

const FLUXO = ["Nenhum", "Escape", "Leve", "Moderado", "Intenso"];

/**
 * Diário em planilha (CSV com ";" e BOM, abre direto no Excel e no Google Planilhas em português).
 * Uma linha por dia, uma coluna por sintoma (0 a 3). O cabeçalho traz o nome e o código HPO.
 */
export function diarioEmCsv(registros: Registro[]): string {
  const sintomas = SINTOMAS.filter((s) => s.tipo === "diario");
  const cel = (t: string) => (/[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t);
  const cab = ["Data", "Menstruação", "PBAC (pontos)", "Comprimidos para dor", ...sintomas.map((s) => `${s.nome} (${s.hpo})`)];
  const linhas = [...registros]
    .sort((a, b) => a.data.localeCompare(b.data))
    .map((r) => [
      r.data,
      FLUXO[r.fluxo] ?? String(r.fluxo),
      r.pbac ? String(pontosPBAC(r.pbac)) : "",
      r.analgesicos ? String(r.analgesicos) : "",
      ...sintomas.map((s) => String(r.sintomas[s.id] ?? 0)),
    ]);
  return "﻿" + [cab, ...linhas].map((l) => l.map(cel).join(";")).join("\r\n") + "\r\n";
}
