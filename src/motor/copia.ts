import { diasEntre } from "./ciclos.ts";

/**
 * O diário mora só no navegador. Se a pessoa limpar os dados do navegador, trocar de celular ou o
 * Safari do iPhone apagar os dados de um site que ficou 7 dias sem ser aberto (regra do WebKit
 * para sites fora da tela de início), meses de anotação somem. Depois de 14 dias anotados, o
 * diário lembra de baixar uma cópia se nunca baixou ou se a última tem 30 dias ou mais.
 */
export const CHAVE_COPIA = "nest:ultima-copia";
export const MINIMO_DIAS = 14;
export const PRAZO_DIAS = 30;

export const DICA_IPHONE =
  "No iPhone, adicione o site à tela de início (Compartilhar, Adicionar à Tela de Início): assim o Safari não apaga os dados quando você passa uma semana sem abrir.";

function dataBR(d: string): string {
  return `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
}

export function lembreteCopia(ultima: string | null, diasAnotados: number, hoje: string): string | null {
  if (diasAnotados < MINIMO_DIAS) return null;
  if (!ultima)
    return `Você já anotou ${diasAnotados} dias e ainda não baixou uma cópia. Se os dados do navegador forem apagados, o diário some junto.`;
  const dias = diasEntre(ultima, hoje);
  if (dias < PRAZO_DIAS) return null;
  return `Sua última cópia é de ${dataBR(ultima)}, há ${dias} dias. O que você anotou depois disso só existe neste aparelho.`;
}
