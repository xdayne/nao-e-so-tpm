/**
 * Quando fazer o preventivo e a mamografia, pelas diretrizes do Ministério da Saúde e do INCA.
 *
 * - Colo do útero (Diretrizes 2025): teste de DNA-HPV dos 25 aos 64 anos, a cada 5 anos se negativo.
 *   Onde ainda é o papanicolau (citopatológico): os 2 primeiros com 1 ano de intervalo e, se normais,
 *   a cada 3 anos.
 * - Mama (Ministério da Saúde, 2025): mamografia a cada 2 anos dos 50 aos 74; dos 40 aos 49 pode ser
 *   feita a pedido, depois de conversar com o profissional sobre prós e contras.
 * Vale para quem não tem sintoma. Sintoma (caroço, sangramento fora de hora) não espera a data.
 */

export type TipoPreventivo = "dna_hpv" | "papanicolau";

export interface DadosRastreio {
  ultimoPreventivo?: string; // AAAA-MM-DD
  tipoPreventivo?: TipoPreventivo;
  preventivosNormais?: number; // papanicolau normais seguidos (os 2 primeiros são anuais)
  ultimaMamografia?: string;
}

export type Situacao = "fora_da_faixa" | "fazer" | "atrasado" | "em_dia" | "conversar";

export interface ItemRastreio {
  exame: string;
  situacao: Situacao;
  proxima?: string;
  texto: string;
}

export function somarAnos(data: string, anos: number): string {
  const [a, m, d] = data.split("-").map(Number);
  const r = new Date(Date.UTC(a + anos, m - 1, d));
  if (r.getUTCMonth() !== m - 1) r.setUTCDate(0); // 29/02 em ano comum vira 28/02
  return r.toISOString().slice(0, 10);
}

const br = (d: string) => d.split("-").reverse().join("/");

function porData(exame: string, ultima: string | undefined, anos: number, hoje: string, rotuloIntervalo: string): ItemRastreio {
  if (!ultima) return { exame, situacao: "fazer", texto: `Sem registro do último. ${rotuloIntervalo}: vale marcar na UBS.` };
  const proxima = somarAnos(ultima, anos);
  return proxima <= hoje
    ? { exame, situacao: "atrasado", proxima, texto: `Era para ${br(proxima)}. Marque na UBS.` }
    : { exame, situacao: "em_dia", proxima, texto: `Em dia. Próximo por volta de ${br(proxima)}. ${rotuloIntervalo}.` };
}

export function preventivo(idade: number, d: DadosRastreio, hoje: string): ItemRastreio {
  const exame = "Preventivo do colo do útero";
  if (idade < 25) return { exame, situacao: "fora_da_faixa", texto: "O rastreio começa aos 25 anos." };
  if (idade > 64) {
    return { exame, situacao: "fora_da_faixa", texto: "Depois dos 64, para, se os últimos exames foram normais. Na dúvida, pergunte na consulta." };
  }
  if (d.tipoPreventivo === "dna_hpv") return porData(exame, d.ultimoPreventivo, 5, hoje, "A cada 5 anos com o teste de DNA-HPV");
  const anual = (d.preventivosNormais ?? 0) < 2;
  return porData(exame, d.ultimoPreventivo, anual ? 1 : 3, hoje, anual ? "Os 2 primeiros papanicolau são anuais" : "A cada 3 anos com o papanicolau");
}

export function mamografia(idade: number, d: DadosRastreio, hoje: string): ItemRastreio {
  const exame = "Mamografia";
  if (idade < 40) return { exame, situacao: "fora_da_faixa", texto: "Sem rastreio antes dos 40, se não houver sintoma ou caso na família." };
  if (idade < 50) {
    return { exame, situacao: "conversar", texto: "Dos 40 aos 49 o SUS faz a pedido: converse com o profissional sobre prós e contras." };
  }
  if (idade > 74) return { exame, situacao: "fora_da_faixa", texto: "Depois dos 74, decida com o médico." };
  return porData(exame, d.ultimaMamografia, 2, hoje, "A cada 2 anos dos 50 aos 74");
}

export function rastreio(idade: number, d: DadosRastreio, hoje: string): ItemRastreio[] {
  return [preventivo(idade, d, hoje), mamografia(idade, d, hoje)];
}
