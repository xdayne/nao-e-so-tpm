// Gera catalogo/anotacoes.tsv no estilo do phenotype.hpoa do HPO: uma linha por (quadro, sintoma).
// Uso: npm run exportar
import { readFileSync, writeFileSync } from "node:fs";

const ler = (f: string) => JSON.parse(readFileSync(new URL(`../catalogo/${f}`, import.meta.url), "utf8"));

export function gerarTsv(quadros: any[], sintomas: any[]): string {
  const porId = new Map(sintomas.map((s) => [s.id, s]));
  const linhas = [
    "#descricao: Anotacoes abertas de quadros confundidos com TPM (projeto Nao E So TPM)",
    "#licenca: CC BY 4.0",
    ["quadro_id", "quadro_nome", "cid11", "ciap2_quadro", "hpo_id", "hpo_rotulo_pt", "ciap2_sintoma", "peso", "essencial", "padrao_ciclo", "idade_min", "idade_max", "fonte"].join("\t"),
  ];
  for (const q of quadros) {
    for (const s of q.sinais) {
      const si = porId.get(s.sintoma);
      linhas.push(
        [q.id, q.nome, q.cid11?.codigo ?? "", q.ciap ?? "", si.hpo, si.tecnico, si.ciap ?? "", s.peso, s.essencial ? "sim" : "nao",
         q.padrao, q.faixa_etaria.min, q.faixa_etaria.max, q.fontes[0].titulo].join("\t"),
      );
    }
  }
  return linhas.join("\n") + "\n";
}

if (import.meta.url === `file://${process.argv[1]}`) {
  writeFileSync(new URL("../catalogo/anotacoes.tsv", import.meta.url), gerarTsv(ler("quadros.json"), ler("sintomas.json")));
  console.log("catalogo/anotacoes.tsv atualizado");
}
