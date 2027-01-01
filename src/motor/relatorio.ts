// Resumo em texto para levar à consulta (também usado na versão impressa).
import { sintomaPorId } from "./catalogo.ts";
import type { Avaliacao, Perfil } from "./avaliar.ts";
import { perguntasSugeridas } from "./perguntas.ts";
import { rastreio } from "./rastreio.ts";
import { compararTratamento, linhasTratamento } from "./tratamento.ts";
import { cefaleiaMenstrual, fraseCefaleia } from "./cefaleia.ts";
import { fraseDestaque, maisPioramAntes } from "./destaques.ts";
import { cobertura, fraseCobertura } from "./cobertura.ts";
import { fraseInterferencia, interferencia } from "./interferencia.ts";
import { emTrintaSegundos } from "./trinta.ts";
import { colicaResistente, fraseColica } from "./colica.ts";
import { fraseTendencia, tendencia } from "./tendencia.ts";
import { fraseNovos, sintomasNovos } from "./novos.ts";
import { frasePersistentes, sintomasPersistentes } from "./desde.ts";
import { avaliarRegularidade, fraseAnalgesicos, LIMITE_PBAC, resumoAnalgesicos, type Registro } from "./ciclos.ts";

export interface LinhaSintoma {
  id: string;
  nome: string;
  hpo: string;
  ciap: string | null;
  diasModeradoOuForte: number;
}

export function sintomasRegistrados(registros: Registro[], perfil: Perfil): LinhaSintoma[] {
  const contagem = new Map<string, number>();
  for (const r of registros) {
    for (const [id, v] of Object.entries(r.sintomas)) {
      if (v >= 2) contagem.set(id, (contagem.get(id) ?? 0) + 1);
      else if (v >= 1 && !contagem.has(id)) contagem.set(id, 0);
    }
  }
  for (const id of perfil.sintomasPerfil ?? []) if (!contagem.has(id)) contagem.set(id, 0);
  return [...contagem.entries()]
    .filter(([id]) => sintomaPorId.has(id))
    .map(([id, dias]) => {
      const s = sintomaPorId.get(id)!;
      return { id, nome: s.nome, hpo: s.hpo, ciap: s.ciap, diasModeradoOuForte: dias };
    })
    .sort((a, b) => b.diasModeradoOuForte - a.diasModeradoOuForte);
}

const NIVEL = { vale_conversar: "Vale conversar na consulta", fique_de_olho: "Fique de olho" };

export function resumoTexto(av: Avaliacao, perfil: Perfil, registros: Registro[], hoje = new Date().toISOString().slice(0, 10)): string {
  const l: string[] = ["NÃO É SÓ TPM: RESUMO PARA A CONSULTA", ""];
  l.push("EM 30 SEGUNDOS", ...emTrintaSegundos(av, perfil, registros).map((f) => `- ${f}`), "");
  l.push(`Idade: ${perfil.idade} anos. Dias registrados: ${registros.length}. Ciclos identificados: ${av.ciclos.length}.`);
  const duracoes = av.ciclos.map((c) => c.duracao).filter((d) => d !== null);
  if (duracoes.length) l.push(`Duração dos ciclos (dias): ${duracoes.join(", ")}.`);
  if (registros.length) l.push(`Qualidade do diário: ${fraseCobertura(cobertura(registros, hoje))}`);
  const reg = perfil.usaHormonio ? null : avaliarRegularidade(av.ciclos, perfil.idade);
  if (reg) {
    l.push(
      reg.achados.length
        ? `Ciclo pelos parâmetros da FIGO (2018): ${reg.achados.join(" ")}`
        : `Ciclo pelos parâmetros da FIGO (2018): dentro do esperado (mediana ${reg.mediana} dias, variação ${reg.variacao}).`,
    );
  }
  if (perfil.usaHormonio) l.push("Usa método hormonal.");
  const comPbac = av.ciclos.filter((c) => c.pbac !== null);
  if (comPbac.length) {
    const acima = comPbac.filter((c) => c.pbac! > LIMITE_PBAC).length;
    l.push(
      `Escala PBAC por ciclo (pontos): ${comPbac.map((c) => c.pbac).join(", ")}. ` +
        `${acima} ciclo(s) acima de ${LIMITE_PBAC}, limite que sugere sangramento intenso (Higham et al., 1990).`,
    );
  }

  const piora = maisPioramAntes(registros);
  if (piora.length) l.push(`O que mais piora antes da menstruação: ${piora.map(fraseDestaque).join(" ")}`);
  const tend = fraseTendencia(tendencia(registros));
  if (tend) l.push(`Ao longo dos meses: ${tend}`);
  const novos = fraseNovos(sintomasNovos(registros));
  if (novos) l.push(`Sintoma novo: ${novos}`);
  const desde = frasePersistentes(sintomasPersistentes(registros));
  if (desde) l.push(`Há quanto tempo: ${desde}`);
  const inter = interferencia(registros);
  const impacto = inter && fraseInterferencia(inter);
  if (impacto) l.push(`Impacto na vida: ${impacto}`);
  const remedio = resumoAnalgesicos(av.ciclos);
  if (remedio) l.push(`Remédio para dor: ${fraseAnalgesicos(remedio)}`);
  const colica = fraseColica(colicaResistente(registros));
  if (colica) l.push(`Cólica: ${colica}`);
  const cabeca = fraseCefaleia(cefaleiaMenstrual(registros));
  if (cabeca) l.push(`Dor de cabeça: ${cabeca}`);
  const trat = perfil.tratamento ? compararTratamento(registros, perfil.tratamento.inicio) : null;
  if (trat) l.push("", ...linhasTratamento(trat, perfil.tratamento!.nome));

  if (av.alarmes.length) {
    l.push("", "SINAIS DE ALARME");
    for (const a of av.alarmes) l.push(`- ${a.mensagem}`);
  }

  l.push("", "SINTOMAS (código HPO / CIAP-2, dias moderados ou fortes)");
  for (const s of sintomasRegistrados(registros, perfil)) {
    l.push(`- ${s.nome}: ${s.hpo}${s.ciap ? ` / ${s.ciap}` : ""}, ${s.diasModeradoOuForte} dia(s)`);
  }

  l.push("", "HIPÓTESES PARA CONVERSAR (não são diagnóstico)");
  if (!av.hipoteses.length) l.push("- Nenhuma hipótese com os dados atuais.");
  for (const h of av.hipoteses) {
    const q = h.quadro;
    const codigos = [q.cid11 ? `CID-11 ${q.cid11.codigo}` : null, q.ciap ? `CIAP-2 ${q.ciap}` : null]
      .filter(Boolean)
      .join(", ");
    l.push(`- ${q.nome}${codigos ? ` (${codigos})` : ""}: ${NIVEL[h.nivel]}${h.preliminar ? ", preliminar" : ""}.`);
    l.push(`  Sinais: ${h.sinais.map((s) => sintomaPorId.get(s.sintoma)?.nome).join(", ")}.`);
    l.push(`  Próximo passo: ${q.proximos_passos[0]}`);
    l.push(`  Fonte: ${q.fontes[0].titulo}`);
  }
  if (perfil.rastreio) {
    l.push("", "EXAMES DE ROTINA (INCA/Ministério da Saúde)");
    for (const i of rastreio(perfil.idade, perfil.rastreio, hoje)) l.push(`- ${i.exame}: ${i.texto}`);
  }
  const perguntas = [...(perfil.perguntas ?? []), ...perguntasSugeridas(av)];
  l.push("", "PERGUNTAS PARA A CONSULTA");
  for (const q of [...new Set(perguntas)]) l.push(`- ${q}`);
  for (const a of av.avisos) l.push("", `Obs.: ${a}`);
  l.push(
    "",
    "Gerado pelo app Não É Só TPM a partir do diário da própria pessoa. Não é diagnóstico: " +
      "as hipóteses seguem regras publicadas no catálogo aberto do projeto, com as fontes.",
  );
  return l.join("\n");
}
