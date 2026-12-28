import type { Avaliacao, Perfil } from "./avaliar.ts";
import type { Registro } from "./ciclos.ts";
import { fraseDestaque, maisPioramAntes } from "./destaques.ts";
import { fraseInterferencia, interferencia } from "./interferencia.ts";

/**
 * O resumo em 30 segundos: até 3 frases para o começo da consulta, que no SUS costuma ser curta.
 * Primeiro o que é urgente (sinal de alarme), depois o que vale conversar, depois o dado mais forte
 * do diário (o sintoma que mais piora antes da menstruação ou quanto os sintomas atrapalham).
 * Só junta o que o resumo completo já diz: não cria conclusão nova.
 */
export function emTrintaSegundos(av: Avaliacao, _perfil: Perfil, registros: Registro[]): string[] {
  const l: string[] = [];
  if (av.alarmes.length) l.push(`Sinal de alarme: ${av.alarmes[0].mensagem}`);
  const conversar = av.hipoteses.filter((h) => h.nivel === "vale_conversar").map((h) => h.quadro.nome_simples);
  const olho = av.hipoteses.filter((h) => h.nivel === "fique_de_olho").map((h) => h.quadro.nome_simples);
  if (conversar.length) l.push(`Quero conversar sobre: ${conversar.slice(0, 2).join(" e ")}.`);
  else if (olho.length) l.push(`Quero ficar de olho em: ${olho.slice(0, 2).join(" e ")}.`);
  else l.push(`Anotei ${registros.length} dia(s) e ${av.ciclos.length} ciclo(s), sem hipótese forte até agora.`);
  const piora = maisPioramAntes(registros, 1)[0];
  if (piora) l.push(`O que mais piora antes da menstruação: ${fraseDestaque(piora)}`);
  const inter = interferencia(registros);
  const impacto = inter && fraseInterferencia(inter);
  if (impacto) l.push(impacto);
  return l.slice(0, 3);
}
