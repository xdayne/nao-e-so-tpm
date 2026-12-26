/**
 * Lê o diário e encontra os ciclos, a duração deles e o padrão dos sintomas por fase.
 *
 * Janelas usadas (modelo do DSM-5-TR e do DRSP):
 * - pré-menstrual: os 7 dias antes do 1º dia da menstruação;
 * - pós-menstrual: do 4º ao 10º dia do ciclo (a "semana depois").
 */

export interface Registro {
  data: string; // AAAA-MM-DD
  fluxo: number; // 0 nada, 1 escape, 2 leve, 3 moderado, 4 intenso
  sintomas: Record<string, number>; // 0 a 3
  pbac?: ContagemPBAC; // opcional: contagem de absorventes do dia
  analgesicos?: number; // opcional: comprimidos para dor tomados no dia
  atrapalhou?: boolean; // opcional: os sintomas atrapalharam trabalho, estudo, casa ou convivência
}

/**
 * Escala PBAC (Pictorial Blood Loss Assessment Chart, Higham, O'Brien e Shaw, 1990).
 * Cada lista é [pouco manchado, metade, encharcado].
 */
export interface ContagemPBAC {
  externo: [number, number, number]; // absorvente: 1, 5, 20 pontos
  interno: [number, number, number]; // absorvente interno: 1, 5, 10 pontos
  coagulosPequenos: number; // 1 ponto (tamanho de uma moeda de 1 real ou menor)
  coagulosGrandes: number; // 5 pontos
  vazamentos: number; // 5 pontos por vez que vazou
}

/** Acima de 100 pontos no ciclo, a escala aponta sangramento menstrual intenso. */
export const LIMITE_PBAC = 100;

export function pontosPBAC(c: ContagemPBAC): number {
  const n = (x: number) => (Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);
  return (
    n(c.externo[0]) * 1 + n(c.externo[1]) * 5 + n(c.externo[2]) * 20 +
    n(c.interno[0]) * 1 + n(c.interno[1]) * 5 + n(c.interno[2]) * 10 +
    n(c.coagulosPequenos) * 1 + n(c.coagulosGrandes) * 5 + n(c.vazamentos) * 5
  );
}

export interface Ciclo {
  inicio: string;
  duracao: number | null; // dias até o próximo início (null no ciclo em andamento)
  diasDeMenstruacao: number;
  diasIntensos: number;
  pbac: number | null; // soma da escala PBAC na menstruação, se houve contagem
  diasComAnalgesico: number; // dias do ciclo em que tomou remédio para dor
  comprimidos: number; // total de comprimidos para dor no ciclo
}

const DIA = 86_400_000;

export function diasEntre(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / DIA);
}

export function somarDias(data: string, n: number): string {
  return new Date(Date.parse(data) + n * DIA).toISOString().slice(0, 10);
}

function ordenar(registros: Registro[]): Registro[] {
  return [...registros].sort((a, b) => a.data.localeCompare(b.data));
}

/** Um ciclo começa no 1º dia com fluxo >= 2 depois de pelo menos 10 dias sem fluxo >= 2. */
export function encontrarCiclos(registros: Registro[]): Ciclo[] {
  const r = ordenar(registros);
  const inicios: string[] = [];
  let ultimoSangramento: string | null = null;
  for (const reg of r) {
    if (reg.fluxo >= 2) {
      if (ultimoSangramento === null || diasEntre(ultimoSangramento, reg.data) >= 10) {
        inicios.push(reg.data);
      }
      ultimoSangramento = reg.data;
    }
  }
  return inicios.map((inicio, i) => {
    const proximo = inicios[i + 1];
    const fim = proximo ?? "9999-12-31";
    const doCiclo = r.filter((x) => x.data >= inicio && x.data < fim);
    let diasDeMenstruacao = 0;
    for (const x of doCiclo) {
      if (diasEntre(inicio, x.data) > 14) break;
      if (x.fluxo >= 1) diasDeMenstruacao = diasEntre(inicio, x.data) + 1;
    }
    const contados = doCiclo.filter((x) => x.pbac && diasEntre(inicio, x.data) <= 14);
    return {
      inicio,
      duracao: proximo ? diasEntre(inicio, proximo) : null,
      diasDeMenstruacao,
      diasIntensos: doCiclo.filter((x) => x.fluxo >= 4).length,
      pbac: contados.length ? contados.reduce((t, x) => t + pontosPBAC(x.pbac!), 0) : null,
      diasComAnalgesico: doCiclo.filter((x) => (x.analgesicos ?? 0) > 0).length,
      comprimidos: doCiclo.reduce((t, x) => t + (x.analgesicos ?? 0), 0),
    };
  });
}

export interface PadraoSintoma {
  pre: number; // média 0-3 na semana antes
  pos: number; // média 0-3 na semana depois
  ciclosAvaliados: number;
}

/** Média do sintoma nas janelas pré e pós-menstrual, considerando só ciclos com as duas janelas registradas. */
export function padraoPorFase(registros: Registro[], sintoma: string): PadraoSintoma {
  const porData = new Map(registros.map((r) => [r.data, r]));
  const ciclos = encontrarCiclos(registros);
  const pres: number[] = [];
  const poss: number[] = [];
  let ciclosAvaliados = 0;
  for (let i = 1; i < ciclos.length; i++) {
    const anterior = ciclos[i - 1].inicio;
    const inicio = ciclos[i].inicio;
    const pre = intervalo(porData, somarDias(inicio, -7), 7, sintoma);
    const pos = intervalo(porData, somarDias(anterior, 3), 7, sintoma);
    if (pre.length >= 4 && pos.length >= 4) {
      ciclosAvaliados++;
      pres.push(...pre);
      poss.push(...pos);
    }
  }
  return { pre: media(pres), pos: media(poss), ciclosAvaliados };
}

function intervalo(porData: Map<string, Registro>, de: string, n: number, sintoma: string) {
  const valores: number[] = [];
  for (let i = 0; i < n; i++) {
    const reg = porData.get(somarDias(de, i));
    if (reg) valores.push(reg.sintomas[sintoma] ?? 0);
  }
  return valores;
}

function media(v: number[]): number {
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
}

export type ClassePadrao = "luteo" | "continuo_com_piora" | "continuo" | "ausente" | "sem_dados";

/**
 * - luteo: forte antes (média >= 1,5) e quase sumido depois (<= 0,5), com queda de pelo menos 70%;
 * - continuo_com_piora: presente depois (>= 1) e pelo menos 30% mais forte antes;
 * - continuo: presente nas duas fases sem piora clara.
 */
export function classificarPadrao(p: PadraoSintoma): ClassePadrao {
  if (p.ciclosAvaliados === 0) return "sem_dados";
  if (p.pre < 1 && p.pos < 1) return "ausente";
  if (p.pre >= 1.5 && p.pos <= 0.5 && p.pos <= p.pre * 0.3) return "luteo";
  if (p.pos >= 1 && p.pre >= p.pos * 1.3) return "continuo_com_piora";
  return "continuo";
}

export interface Previsao {
  proxima: string; // data mais provável do 1º dia
  cedo: string; // faixa provável, pela variação dos últimos ciclos
  tarde: string;
  semanaAntes: [string, string]; // janela pré-menstrual prevista (a que o diário mais precisa)
  ciclosUsados: number;
  irregular: boolean; // variação acima de 7 dias: previsão pouco confiável
}

/**
 * Previsão da próxima menstruação pela mediana dos últimos ciclos completos (até 6).
 * Não serve como método para evitar gravidez: é só para lembrar de anotar a semana certa.
 */
export function preverProxima(ciclos: Ciclo[], hoje: string): Previsao | null {
  const duracoes = ciclos.map((c) => c.duracao).filter((d): d is number => d !== null).slice(-6);
  const atual = ciclos[ciclos.length - 1];
  if (duracoes.length < 2 || !atual || atual.duracao !== null) return null;
  const ordem = [...duracoes].sort((a, b) => a - b);
  const meio = Math.floor(ordem.length / 2);
  const mediana = ordem.length % 2 ? ordem[meio] : Math.round((ordem[meio - 1] + ordem[meio]) / 2);
  let proxima = somarDias(atual.inicio, mediana);
  // Se já passou da data e ainda não veio, a previsão anda junto com hoje.
  if (proxima < hoje) proxima = hoje;
  const variacao = ordem[ordem.length - 1] - ordem[0];
  const folga = Math.max(2, Math.ceil(variacao / 2));
  return {
    proxima,
    cedo: somarDias(proxima, -folga),
    tarde: somarDias(proxima, folga),
    semanaAntes: [somarDias(proxima, -7), somarDias(proxima, -1)],
    ciclosUsados: duracoes.length,
    irregular: variacao > 7,
  };
}

export interface Regularidade {
  ciclosUsados: number;
  mediana: number;
  variacao: number; // diferença entre o ciclo mais longo e o mais curto
  limiteVariacao: number;
  frequencia: "frequente" | "normal" | "infrequente"; // < 24, 24 a 38, > 38 dias
  regular: boolean;
  menstruacaoLonga: number; // ciclos com mais de 8 dias de sangramento
  achados: string[]; // frases simples; vazio quando tudo está dentro do esperado
}

/**
 * Compara os ciclos com os parâmetros de sangramento normal da FIGO (Munro et al., 2018):
 * frequência de 24 a 38 dias, duração de até 8 dias e variação entre o ciclo mais curto e o
 * mais longo de até 7 dias (até 9 dias entre 18 e 25 anos e entre 42 e 45, quando a variação
 * é naturalmente maior). Precisa de pelo menos 3 ciclos completos.
 */
export function avaliarRegularidade(ciclos: Ciclo[], idade: number): Regularidade | null {
  const completos = ciclos.filter((c) => c.duracao !== null).slice(-6);
  if (completos.length < 3) return null;
  const d = completos.map((c) => c.duracao!).sort((a, b) => a - b);
  const meio = Math.floor(d.length / 2);
  const mediana = d.length % 2 ? d[meio] : Math.round((d[meio - 1] + d[meio]) / 2);
  const variacao = d[d.length - 1] - d[0];
  const limiteVariacao = (idade >= 18 && idade <= 25) || (idade >= 42 && idade <= 45) ? 9 : 7;
  const frequencia = mediana < 24 ? "frequente" : mediana > 38 ? "infrequente" : "normal";
  const menstruacaoLonga = completos.filter((c) => c.diasDeMenstruacao > 8).length;
  const regular = variacao <= limiteVariacao;
  const achados: string[] = [];
  if (frequencia === "frequente") achados.push(`Ciclos curtos (mediana de ${mediana} dias; o esperado é de 24 a 38).`);
  if (frequencia === "infrequente") achados.push(`Ciclos longos (mediana de ${mediana} dias; o esperado é de 24 a 38).`);
  if (!regular) achados.push(`Ciclos irregulares: variam ${variacao} dias entre o mais curto e o mais longo (até ${limiteVariacao} é o esperado na sua idade).`);
  if (menstruacaoLonga) achados.push(`${menstruacaoLonga} menstruação(ões) com mais de 8 dias de sangramento.`);
  return { ciclosUsados: completos.length, mediana, variacao, limiteVariacao, frequencia, regular, menstruacaoLonga, achados };
}

/**
 * Remédio para dor por ciclo. Cólica que pede remédio vários dias todo ciclo, ou que não passa com ele,
 * é um dos sinais que a diretriz de endometriose da ESHRE (2022) manda investigar.
 */
export interface ResumoAnalgesicos {
  ciclosComRegistro: number; // ciclos completos com algum comprimido anotado
  ciclosCompletos: number;
  mediaDias: number; // média de dias com remédio por ciclo completo
  mediaComprimidos: number;
  vale_conversar: boolean;
}

export const DIAS_REMEDIO_ALERTA = 3;

export function resumoAnalgesicos(ciclos: Ciclo[]): ResumoAnalgesicos | null {
  const completos = ciclos.filter((c) => c.duracao !== null);
  const com = completos.filter((c) => c.comprimidos > 0);
  if (!com.length) return null;
  const media = (f: (c: Ciclo) => number) => Math.round((completos.reduce((t, c) => t + f(c), 0) / completos.length) * 10) / 10;
  const mediaDias = media((c) => c.diasComAnalgesico);
  return {
    ciclosComRegistro: com.length,
    ciclosCompletos: completos.length,
    mediaDias,
    mediaComprimidos: media((c) => c.comprimidos),
    vale_conversar: completos.length >= 2 && com.length === completos.length && mediaDias >= DIAS_REMEDIO_ALERTA,
  };
}

/** Frase para o resumo e para o texto da consulta. */
export function fraseAnalgesicos(r: ResumoAnalgesicos): string {
  const v = (n: number) => String(n).replace(".", ",");
  return (
    `Tomou remédio para dor em ${r.ciclosComRegistro} de ${r.ciclosCompletos} ciclo(s), ` +
    `em média ${v(r.mediaDias)} dia(s) e ${v(r.mediaComprimidos)} comprimido(s) por ciclo.` +
    (r.vale_conversar ? " Precisar de remédio vários dias em todo ciclo vale conversar na consulta (ESHRE, 2022)." : "")
  );
}
