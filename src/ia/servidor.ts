/**
 * Servidor opcional para a função "descrever com suas palavras".
 * O resto do app funciona sem ele. Nada é gravado: o texto vive só durante a requisição.
 *
 *   ant auth login   # ou defina ANTHROPIC_API_KEY
 *   npm run ia       # sobe em http://localhost:8787
 *   VITE_IA_URL=http://localhost:8787 npm run dev
 */
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { mapearTexto, type ClienteClaude } from "./mapear.ts";

const ler = (f: string) => JSON.parse(readFileSync(new URL(`../../catalogo/${f}`, import.meta.url), "utf8"));
const sintomas = ler("sintomas.json").filter((s: { tipo: string }) => s.tipo !== "derivado");
const alarmes = ler("alarmes.json");
const cliente = new Anthropic() as unknown as ClienteClaude;
const ORIGEM = process.env.ORIGEM_PERMITIDA ?? "http://localhost:5173";
const PORTA = Number(process.env.PORTA ?? 8787);

createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", ORIGEM);
  res.setHeader("Access-Control-Allow-Headers", "content-type");
  if (req.method === "OPTIONS") return res.writeHead(204).end();
  if (req.method !== "POST" || req.url !== "/api/mapear") return res.writeHead(404).end();

  let corpo = "";
  for await (const parte of req) {
    corpo += parte;
    if (corpo.length > 10_000) return res.writeHead(413).end();
  }
  let texto = "";
  try {
    texto = String(JSON.parse(corpo).texto ?? "");
  } catch {
    return res.writeHead(400).end();
  }
  const resultado = await mapearTexto(texto, sintomas, alarmes, cliente);
  res.writeHead(resultado.ok ? 200 : 422, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(resultado));
}).listen(PORTA, () => console.log(`IA ouvindo em http://localhost:${PORTA}`));
