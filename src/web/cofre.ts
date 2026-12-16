// Cofre do diário: criptografia de verdade com a Web Crypto do navegador.
// A senha (PIN) vira chave com PBKDF2-SHA256 e os dados são cifrados com AES-GCM.
// Sem a senha não há como ler o diário, nem por nós: esqueceu, só resta apagar.

export interface Cofre {
  v: 1;
  sal: string; // base64
  iv: string; // base64
  dados: string; // base64 (texto cifrado + etiqueta do GCM)
}

export const ITERACOES = 250_000;
const enc = new TextEncoder();
const dec = new TextDecoder();

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const deB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const aleatorio = (n: number) => crypto.getRandomValues(new Uint8Array(n));

export function pinValido(pin: string): boolean {
  return /^\d{4,8}$/.test(pin);
}

export interface Chave {
  chave: CryptoKey;
  sal: Uint8Array;
}

export async function derivarChave(pin: string, sal: Uint8Array = aleatorio(16)): Promise<Chave> {
  if (!pinValido(pin)) throw new Error("A senha precisa ter de 4 a 8 números.");
  const base = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveKey"]);
  const chave = await crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: sal as BufferSource, iterations: ITERACOES },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  return { chave, sal };
}

export async function cifrar(texto: string, c: Chave): Promise<Cofre> {
  const iv = aleatorio(12); // IV novo a cada gravação
  const dados = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource }, c.chave, enc.encode(texto));
  return { v: 1, sal: b64(c.sal), iv: b64(iv), dados: b64(new Uint8Array(dados)) };
}

/** Abre o cofre. Senha errada (ou cofre adulterado) lança erro. */
export async function abrir(cofre: Cofre, pin: string): Promise<{ texto: string; chave: Chave }> {
  const chave = await derivarChave(pin, deB64(cofre.sal));
  try {
    const claro = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: deB64(cofre.iv) as BufferSource },
      chave.chave,
      deB64(cofre.dados) as BufferSource,
    );
    return { texto: dec.decode(claro), chave };
  } catch {
    throw new Error("Senha errada.");
  }
}
