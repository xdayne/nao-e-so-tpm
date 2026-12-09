// Tudo fica no aparelho (localStorage). Nada vai para servidor.
import type { Perfil } from "../motor/avaliar.ts";
import type { Registro } from "../motor/ciclos.ts";

const CHAVE_DIARIO = "nest:diario";
const CHAVE_PERFIL = "nest:perfil";

export function lerDiario(): Registro[] {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_DIARIO) ?? "[]");
  } catch {
    return [];
  }
}

export function salvarRegistro(r: Registro): void {
  const lista = lerDiario().filter((x) => x.data !== r.data);
  lista.push(r);
  lista.sort((a, b) => a.data.localeCompare(b.data));
  localStorage.setItem(CHAVE_DIARIO, JSON.stringify(lista));
}

export function lerPerfil(): Perfil | null {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_PERFIL) ?? "null");
  } catch {
    return null;
  }
}

export function salvarPerfil(p: Perfil): void {
  localStorage.setItem(CHAVE_PERFIL, JSON.stringify(p));
}

export function exportar(): string {
  return JSON.stringify({ versao: 1, perfil: lerPerfil(), diario: lerDiario() }, null, 2);
}

export function importar(json: string): void {
  const d = JSON.parse(json);
  if (!Array.isArray(d.diario)) throw new Error("Arquivo inválido");
  localStorage.setItem(CHAVE_DIARIO, JSON.stringify(d.diario));
  if (d.perfil) localStorage.setItem(CHAVE_PERFIL, JSON.stringify(d.perfil));
}

export function apagarTudo(): void {
  localStorage.removeItem(CHAVE_DIARIO);
  localStorage.removeItem(CHAVE_PERFIL);
}
