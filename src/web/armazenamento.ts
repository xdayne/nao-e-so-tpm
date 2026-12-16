// Tudo fica no aparelho (localStorage). Nada vai para servidor.
// Com senha ativada, o diário e o perfil ficam só cifrados em "nest:cofre" (ver cofre.ts);
// depois de destrancar, vivem em memória até a página fechar ou alguém tocar em "Trancar".
import type { Perfil } from "../motor/avaliar.ts";
import type { Registro } from "../motor/ciclos.ts";
import { abrir, cifrar, derivarChave, type Chave, type Cofre } from "./cofre.ts";

const CHAVE_DIARIO = "nest:diario";
const CHAVE_PERFIL = "nest:perfil";
const CHAVE_COFRE = "nest:cofre";

interface Dados {
  diario: Registro[];
  perfil: Perfil | null;
}

let aberto: { dados: Dados; chave: Chave } | null = null;
let gravando: Promise<void> = Promise.resolve();

function lerJson<T>(chave: string, padrao: T): T {
  try {
    return JSON.parse(localStorage.getItem(chave) ?? "null") ?? padrao;
  } catch {
    return padrao;
  }
}

export const temSenha = () => localStorage.getItem(CHAVE_COFRE) !== null;
export const trancado = () => temSenha() && !aberto;

function dados(): Dados {
  if (aberto) return aberto.dados;
  if (temSenha()) return { diario: [], perfil: null }; // trancado: nada à vista
  return { diario: lerJson(CHAVE_DIARIO, []), perfil: lerJson(CHAVE_PERFIL, null) };
}

function gravar(d: Dados): Promise<void> {
  if (aberto) {
    aberto.dados = d;
    const { chave } = aberto;
    gravando = gravando.then(async () => {
      localStorage.setItem(CHAVE_COFRE, JSON.stringify(await cifrar(JSON.stringify(d), chave)));
    });
    return gravando;
  }
  if (temSenha()) throw new Error("O diário está trancado.");
  localStorage.setItem(CHAVE_DIARIO, JSON.stringify(d.diario));
  if (d.perfil) localStorage.setItem(CHAVE_PERFIL, JSON.stringify(d.perfil));
  else localStorage.removeItem(CHAVE_PERFIL);
  return Promise.resolve();
}

/** Espera a última gravação cifrada terminar (útil antes de trancar e nos testes). */
export const gravacaoPendente = () => gravando;

export function lerDiario(): Registro[] {
  return dados().diario;
}

export function salvarRegistro(r: Registro): void {
  const d = dados();
  const lista = d.diario.filter((x) => x.data !== r.data);
  lista.push(r);
  lista.sort((a, b) => a.data.localeCompare(b.data));
  void gravar({ ...d, diario: lista });
}

export function lerPerfil(): Perfil | null {
  return dados().perfil;
}

export function salvarPerfil(p: Perfil): void {
  void gravar({ ...dados(), perfil: p });
}

export function exportar(): string {
  return JSON.stringify({ versao: 1, perfil: lerPerfil(), diario: lerDiario() }, null, 2);
}

export function importar(json: string): void {
  const d = JSON.parse(json);
  if (!Array.isArray(d.diario)) throw new Error("Arquivo inválido");
  void gravar({ diario: d.diario, perfil: d.perfil ?? dados().perfil });
}

export function apagarTudo(): void {
  localStorage.removeItem(CHAVE_DIARIO);
  localStorage.removeItem(CHAVE_PERFIL);
  localStorage.removeItem(CHAVE_COFRE);
  aberto = null;
}

/** Liga a senha: cifra o que existe e apaga a versão aberta. */
export async function ativarSenha(pin: string): Promise<void> {
  const d = dados();
  aberto = { dados: d, chave: await derivarChave(pin) };
  await gravar(d);
  localStorage.removeItem(CHAVE_DIARIO);
  localStorage.removeItem(CHAVE_PERFIL);
}

/** Tira a senha: volta a guardar sem cifra. Só com o diário destrancado. */
export async function tirarSenha(): Promise<void> {
  if (!aberto) throw new Error("Destranque antes de tirar a senha.");
  await gravando;
  const d = aberto.dados;
  aberto = null;
  localStorage.removeItem(CHAVE_COFRE);
  await gravar(d);
}

/** Tenta destrancar. Devolve false se a senha estiver errada. */
export async function destrancar(pin: string): Promise<boolean> {
  const cofre = lerJson<Cofre | null>(CHAVE_COFRE, null);
  if (!cofre) return true;
  try {
    const { texto, chave } = await abrir(cofre, pin);
    aberto = { dados: JSON.parse(texto), chave };
    return true;
  } catch {
    return false;
  }
}

export async function trancar(): Promise<void> {
  await gravando;
  aberto = null;
}
