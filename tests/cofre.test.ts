import { beforeEach, expect, it } from "vitest";
import { abrir, cifrar, derivarChave, pinValido } from "../src/web/cofre.ts";
import * as db from "../src/web/armazenamento.ts";

// localStorage mínimo para rodar no Node
const mapa = new Map<string, string>();
globalThis.localStorage = {
  getItem: (k: string) => mapa.get(k) ?? null,
  setItem: (k: string, v: string) => void mapa.set(k, String(v)),
  removeItem: (k: string) => void mapa.delete(k),
  clear: () => mapa.clear(),
  key: (i: number) => [...mapa.keys()][i] ?? null,
  get length() {
    return mapa.size;
  },
} as Storage;

beforeEach(async () => {
  await db.trancar();
  db.apagarTudo();
});

const dia = { data: "2026-12-01", fluxo: 3, sintomas: { colica: 2 } };

it("aceita só PIN de 4 a 8 números", () => {
  expect(pinValido("1234")).toBe(true);
  expect(pinValido("12345678")).toBe(true);
  expect(pinValido("123")).toBe(false);
  expect(pinValido("12a4")).toBe(false);
});

it("cifra e abre com a senha certa, recusa a errada", async () => {
  const c = await derivarChave("4321");
  const cofre = await cifrar("segredo do diário", c);
  expect(cofre.dados).not.toContain("segredo");
  expect((await abrir(cofre, "4321")).texto).toBe("segredo do diário");
  await expect(abrir(cofre, "0000")).rejects.toThrow("Senha errada");
});

it("cada gravação usa IV novo", async () => {
  const c = await derivarChave("4321");
  const [a, b] = [await cifrar("x", c), await cifrar("x", c)];
  expect(a.iv).not.toBe(b.iv);
  expect(a.dados).not.toBe(b.dados);
});

it("com senha, nada fica legível no aparelho e o diário some ao trancar", async () => {
  db.salvarRegistro(dia);
  await db.ativarSenha("2468");
  expect(mapa.has("nest:diario")).toBe(false);
  expect([...mapa.values()].join()).not.toContain("colica");
  db.salvarRegistro({ ...dia, data: "2026-12-02" });
  await db.gravacaoPendente();
  await db.trancar();
  expect(db.trancado()).toBe(true);
  expect(db.lerDiario()).toEqual([]);
  expect(() => db.salvarPerfil({ idade: 30 } as never)).toThrow("trancado");
  expect(await db.destrancar("1111")).toBe(false);
  expect(await db.destrancar("2468")).toBe(true);
  expect(db.lerDiario().map((r) => r.data)).toEqual(["2026-12-01", "2026-12-02"]);
});

it("tirar a senha volta a guardar sem cifra", async () => {
  db.salvarRegistro(dia);
  await db.ativarSenha("2468");
  await db.tirarSenha();
  expect(db.temSenha()).toBe(false);
  expect(JSON.parse(mapa.get("nest:diario")!)[0].data).toBe("2026-12-01");
});

it("apagar tudo também apaga o cofre (saída para senha esquecida)", async () => {
  db.salvarRegistro(dia);
  await db.ativarSenha("2468");
  await db.trancar();
  db.apagarTudo();
  expect(db.temSenha()).toBe(false);
  expect(db.lerDiario()).toEqual([]);
});
