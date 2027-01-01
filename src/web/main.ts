import "./estilo.css";
import { ALARMES, NOMES_GRUPO, QUADROS, SINTOMAS, quadroPorId, sintomaPorId, type Grupo } from "../motor/catalogo.ts";
import { avaliar, type Perfil, type RelatoCiclo } from "../motor/avaliar.ts";
import { cefaleiaMenstrual, fraseCefaleia } from "../motor/cefaleia.ts";
import { fraseDestaque, maisPioramAntes } from "../motor/destaques.ts";
import { cicloMedio, deslocamentos, rotuloDia } from "../motor/ciclomedio.ts";
import { emTrintaSegundos } from "../motor/trinta.ts";
import { colicaResistente, fraseColica } from "../motor/colica.ts";
import { fraseTendencia, tendencia } from "../motor/tendencia.ts";
import { fraseNovos, sintomasNovos } from "../motor/novos.ts";
import { mesAno, sintomasPersistentes } from "../motor/desde.ts";
import { CHAVE_COPIA, DICA_IPHONE, lembreteCopia } from "../motor/copia.ts";
import { indice, navIndice } from "../motor/indice.ts";
import { linkWhatsApp, recadoFamilia } from "../motor/recado.ts";
import { cobertura, fraseCobertura, fraseSalvo } from "../motor/cobertura.ts";
import { fraseInterferencia, interferencia } from "../motor/interferencia.ts";
import { avaliarRegularidade, encontrarCiclos, fraseAnalgesicos, resumoAnalgesicos, LIMITE_PBAC, pontosPBAC, preverProxima, somarDias, type ContagemPBAC, type Registro } from "../motor/ciclos.ts";
import { resumoTexto, sintomasRegistrados } from "../motor/relatorio.ts";
import { diarioEmCsv } from "../motor/planilha.ts";
import { diarioEmFhir } from "../motor/fhir.ts";
import { lembreteDiarioIcs, previsaoIcs } from "../motor/lembrete.ts";
import { perguntasProprias, perguntasSugeridas } from "../motor/perguntas.ts";
import { rastreio, type TipoPreventivo } from "../motor/rastreio.ts";
import { compararTratamento, type Comparacao } from "../motor/tratamento.ts";
import { LEGENDA_FLUXO, LEGENDA_SINTOMA, linhasFolha } from "../motor/folha.ts";
import * as db from "./armazenamento.ts";

const app = document.getElementById("app")!;
const IA_URL = import.meta.env.VITE_IA_URL as string | undefined;

const esc = (s: unknown) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const hoje = () => new Date().toLocaleDateString("sv-SE");

const ESCALA = ["Nada", "Leve", "Moderado", "Forte"];
const FLUXO = ["Nenhum", "Escape", "Leve", "Moderado", "Intenso"];

function fonteHtml(f: { titulo: string; url: string | null }) {
  return f.url ? `<a href="${esc(f.url)}" rel="noopener" target="_blank" title="Abre em nova aba">${esc(f.titulo)}</a>` : esc(f.titulo);
}

function ouvir() {
  return `<button type="button" class="secundario ouvir" data-acao="ouvir"><svg class="i" aria-hidden="true"><use href="#i-som"/></svg> Ouvir esta página</button>`;
}

// ---------- páginas ----------

function porta(href: string, icone: string, titulo: string, texto: string, extra = "") {
  return `<a class="porta ${icone} ${extra}" href="${href}"><span class="icone"><svg class="i" aria-hidden="true"><use href="#i-${icone}"/></svg></span><span class="texto"><strong>${titulo}</strong><span>${texto}</span></span><svg class="i seta" aria-hidden="true"><use href="#i-seta"/></svg></a>`;
}

function inicio() {
  return `
  <section class="capa">
    <p class="selo"><svg class="i" aria-hidden="true"><use href="#i-cadeado"/></svg> Sem cadastro. Seus dados ficam no seu celular.</p>
    <h1>Não é só TPM</h1>
    <p class="lead">Cólica que não passa, humor que vira do avesso, cansaço que não melhora.
    Muita coisa que chamam de "TPM" tem outro nome, e tem tratamento.</p>
    ${ouvir()}
  </section>
  <div class="portas">
    ${porta("#/atlas", "atlas", "Aprender", "Atlas aberto: o que cada sintoma pode indicar, em linguagem simples, com as fontes.")}
    ${porta("#/diario", "diario", "Registrar", "Diário de 1 minuto por dia. Fica só no seu celular.")}
    ${porta("#/relatorio", "resumo", "Levar à consulta", "Resumo dos seus ciclos com hipóteses para conversar e códigos que a UBS usa.")}
    ${porta("#/alarmes", "ajuda", "Quando procurar ajuda já", "Sinais que não podem esperar.", "alerta")}
  </div>
  <p class="nota">Sem celular? <a href="#/folha">Imprima o diário em papel</a>.</p>
  <p class="nota">Este app não dá diagnóstico. Ele organiza o que você sente para encurtar o caminho até o cuidado.</p>`;
}

function atlas() {
  const grupos = (Object.keys(NOMES_GRUPO) as Grupo[]).map((g) => {
    const itens = SINTOMAS.filter((s) => s.grupo === g)
      .map((s) => `<li><a href="#/atlas/sintoma/${s.id}">${esc(s.nome)}</a></li>`)
      .join("");
    return `<div><h3>${esc(NOMES_GRUPO[g])}</h3><ul>${itens}</ul></div>`;
  });
  return `
  <h1>Atlas</h1>
  <p>Escolha um quadro ou um sintoma. Cada página diz por que ele se confunde com TPM, o que fazer e onde procurar no SUS.</p>
  ${ouvir()}
  <label for="busca">Buscar</label>
  <input id="busca" type="search" placeholder="Ex.: cólica, cansaço, pelos" autocomplete="off">
  <h2>Quadros que se confundem com TPM</h2>
  <ul class="cartoes" id="lista-quadros">
    ${QUADROS.map(
      (q) => `<li data-busca="${esc((q.nome + " " + q.nome_simples + " " + q.resumo).toLowerCase())}">
      <a href="#/atlas/quadro/${q.id}"><strong>${esc(q.nome_simples)}</strong><span>${esc(q.nome)}</span></a></li>`,
    ).join("")}
  </ul>
  <h2>Sintomas</h2>
  <div class="grupos" id="lista-sintomas">${grupos.join("")}</div>`;
}

function paginaQuadro(id: string) {
  const q = quadroPorId.get(id);
  if (!q) return naoAchou();
  const sinais = q.sinais
    .map((s) => {
      const si = sintomaPorId.get(s.sintoma)!;
      return `<li><a href="#/atlas/sintoma/${si.id}">${esc(si.nome)}</a>${s.essencial ? " <span class='tag'>sinal principal</span>" : ""}</li>`;
    })
    .join("");
  const codigos = [
    q.cid11 ? `CID-11 ${esc(q.cid11.codigo)}${q.cid11.conferido ? "" : " (a conferir)"}` : null,
    q.ciap ? `CIAP-2 ${esc(q.ciap)}` : null,
  ].filter(Boolean);
  return `
  <p class="migalha"><a href="#/atlas">Atlas</a></p>
  <h1>${esc(q.nome_simples)}</h1>
  <p class="tecnico">${esc(q.nome)}${codigos.length ? ` · ${codigos.join(" · ")}` : ""}</p>
  ${ouvir()}
  <p class="lead">${esc(q.resumo)}</p>
  <h2>Por que se confunde</h2><p>${esc(q.por_que_confunde)}</p>
  ${q.prevalencia ? `<p><strong>Quantas pessoas:</strong> ${esc(q.prevalencia.texto)} (${esc(q.prevalencia.fonte)}).</p>` : ""}
  <h2>Sinais</h2><ul>${sinais}</ul>
  ${q.padrao === "luteo" ? "<p>O que diferencia: os sintomas aparecem na semana antes da menstruação e <strong>somem</strong> na semana depois.</p>" : ""}
  ${q.padrao === "continuo_com_piora" ? "<p>O que diferencia: os sintomas existem <strong>o mês todo</strong> e só pioram antes da menstruação.</p>" : ""}
  <h2>O que fazer</h2><ol>${q.proximos_passos.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>
  <p><strong>Onde procurar:</strong> ${esc(q.onde)}.</p>
  ${q.instrumentos.length ? `<p><strong>Ferramentas que ajudam:</strong> ${q.instrumentos.map(esc).join("; ")}.</p>` : ""}
  <h2>Fontes</h2><ul class="fontes">${q.fontes.map((f) => `<li>${fonteHtml(f)}</li>`).join("")}</ul>
  <p class="nota">Informação educativa. Não substitui consulta.</p>`;
}

function paginaSintoma(id: string) {
  const s = sintomaPorId.get(id);
  if (!s) return naoAchou();
  const quadros = QUADROS.filter((q) => q.sinais.some((x) => x.sintoma === id));
  return `
  <p class="migalha"><a href="#/atlas">Atlas</a></p>
  <h1>${esc(s.nome)}</h1>
  <p class="tecnico">${esc(s.tecnico)} · HPO ${esc(s.hpo)}${s.ciap ? ` · CIAP-2 ${esc(s.ciap)}` : ""}</p>
  ${ouvir()}
  <p class="lead">${esc(s.explicacao)}</p>
  <h2>Pode fazer parte de</h2>
  <ul class="cartoes">${quadros
    .map((q) => `<li><a href="#/atlas/quadro/${q.id}"><strong>${esc(q.nome_simples)}</strong><span>${esc(q.nome)}</span></a></li>`)
    .join("")}</ul>
  <p>Um sintoma sozinho raramente diz muito. O que ajuda é ver <strong>quando</strong> ele aparece no ciclo e
  <strong>com quais outros</strong>. Para isso existe o <a href="#/diario">diário</a>.</p>`;
}

function alarmes() {
  const ordem = { agora: "Agora", hoje: "Hoje", dias: "Nos próximos dias" };
  return `
  <h1>Quando procurar ajuda já</h1>
  ${ouvir()}
  <ul class="alarmes">${ALARMES.map(
    (a) => `<li class="${a.urgencia}"><strong>${ordem[a.urgencia]}:</strong> ${esc(a.pergunta)}<br>${esc(a.mensagem)}</li>`,
  ).join("")}</ul>
  <p><strong>CVV 188</strong> (apoio emocional, 24 h, gratuito) · <strong>SAMU 192</strong></p>`;
}

function formPerfil(p: Perfil | null) {
  const marcado = (id: string) => (p?.sintomasPerfil?.includes(id) ? "checked" : "");
  const alarmeMarcado = (id: string) => (p?.alarmes?.includes(id) ? "checked" : "");
  const relato = p?.relatoCiclo ?? "nao_sei";
  const opcoesCiclo: [RelatoCiclo, string][] = [
    ["regular", "Vêm mais ou menos no mesmo intervalo"],
    ["irregular", "Variam muito de um mês para outro"],
    ["longos", "Costumam demorar mais de 35 dias"],
    ["sem_90_dias", "Estou há 90 dias ou mais sem menstruar"],
    ["nao_sei", "Não sei"],
  ];
  return `
  <details ${p ? "" : "open"} class="perfil">
    <summary>Sobre você ${p ? "(preenchido)" : "(preencha uma vez)"}</summary>
    <form id="form-perfil">
      <div class="linha">
        <div><label for="idade">Idade</label><input id="idade" name="idade" type="number" min="10" max="80" required value="${p?.idade ?? ""}"></div>
        <div><label for="menarca">Idade da primeira menstruação</label><input id="menarca" name="menarca" type="number" min="7" max="20" value="${p?.idadePrimeiraMenstruacao ?? ""}"></div>
      </div>
      <label class="caixa"><input type="checkbox" name="hormonio" ${p?.usaHormonio ? "checked" : ""}> Uso pílula, DIU hormonal, implante ou injeção</label>
      <label class="caixa"><input type="checkbox" name="gestante" ${p?.gestanteOuPuerperio ? "checked" : ""}> Estou grávida ou tive bebê há menos de 1 ano</label>
      <label class="caixa"><input type="checkbox" name="menopausa" ${p?.semMenstruar12Meses ? "checked" : ""}> Estou há 12 meses ou mais sem menstruar (menopausa)</label>
      <label class="caixa"><input type="checkbox" name="fluxo" ${p?.relatoFluxoIntenso ? "checked" : ""}> Minha menstruação costuma ser muito forte (troco a cada 1 a 2 horas, vazo à noite, coágulos grandes)</label>
      <fieldset><legend>Meus ciclos, no último ano</legend>
        ${opcoesCiclo.map(([v, t]) => `<label class="caixa"><input type="radio" name="ciclo" value="${v}" ${relato === v ? "checked" : ""}> ${t}</label>`).join("")}
      </fieldset>
      <fieldset><legend>Tenho notado</legend>
        ${SINTOMAS.filter((s) => s.tipo === "perfil")
          .map((s) => `<label class="caixa"><input type="checkbox" name="perfil" value="${s.id}" ${marcado(s.id)}> ${esc(s.nome)}</label>`)
          .join("")}
      </fieldset>
      <fieldset class="alarme-campo"><legend>Algum destes aconteceu?</legend>
        ${ALARMES.map((a) => `<label class="caixa"><input type="checkbox" name="alarme" value="${a.id}" ${alarmeMarcado(a.id)}> ${esc(a.pergunta)}</label>`).join("")}
      </fieldset>
      <button type="submit">Salvar</button>
    </form>
  </details>`;
}

function diario() {
  const p = db.lerPerfil();
  const pedida = new URLSearchParams(location.hash.split("?")[1] ?? "").get("data") ?? "";
  const data = /^\d{4}-\d{2}-\d{2}$/.test(pedida) ? pedida : hoje();
  const reg = db.lerDiario().find((r) => r.data === data);
  const grupos = (Object.keys(NOMES_GRUPO) as Grupo[]).filter((g) => g !== "sangramento");
  const campos = grupos
    .map((g) => {
      const itens = SINTOMAS.filter((s) => s.grupo === g && s.tipo === "diario")
        .map((s) => {
          const v = reg?.sintomas[s.id] ?? 0;
          return `<div class="sintoma"><span id="r-${s.id}">${esc(s.nome)}</span>
          <div class="escala" role="radiogroup" aria-labelledby="r-${s.id}">
          ${ESCALA.map((t, i) => `<label><input type="radio" name="s-${s.id}" value="${i}" ${v === i ? "checked" : ""}><span>${t}</span></label>`).join("")}
          </div></div>`;
        })
        .join("");
      return itens ? `<fieldset><legend>${esc(NOMES_GRUPO[g])}</legend>${itens}</fieldset>` : "";
    })
    .join("");
  const ia = IA_URL
    ? `<fieldset><legend>Descrever com suas palavras (opcional, usa IA)</legend>
       <p class="nota">O texto vai para a IA só para sugerir os itens abaixo, sem seu nome, e não é guardado. Você confirma cada sugestão.</p>
       <label for="texto-ia">O que você está sentindo</label>
       <textarea id="texto-ia" rows="3" maxlength="2000" placeholder="Ex.: cólica que desce pra perna e dói pra evacuar"></textarea>
       <button type="button" class="secundario" data-acao="ia">Sugerir itens</button>
       <div id="saida-ia" aria-live="polite"></div></fieldset>`
    : "";
  return `
  <h1>Diário</h1>
  ${avisoCopia()}
  ${avisoPrevisao(p)}
  ${formPerfil(p)}
  <p id="perfil-ok" role="status" class="previsao" hidden></p>
  <form id="form-dia">
    <div class="linha"><div><label for="data">Dia</label>
      <input id="data" name="data" type="date" value="${data}" max="${hoje()}"></div></div>
    <fieldset><legend>Menstruação hoje</legend>
      <div class="escala larga" role="radiogroup" aria-label="Fluxo">
      ${FLUXO.map((t, i) => `<label><input type="radio" name="fluxo" value="${i}" ${(reg?.fluxo ?? 0) === i ? "checked" : ""}><span>${t}</span></label>`).join("")}
      </div>
      <div class="sintoma"><span id="r-sangramento_entre">Sangramento fora da menstruação</span>
        <div class="escala" role="radiogroup" aria-labelledby="r-sangramento_entre">
        ${ESCALA.map((t, i) => `<label><input type="radio" name="s-sangramento_entre" value="${i}" ${(reg?.sintomas.sangramento_entre ?? 0) === i ? "checked" : ""}><span>${t}</span></label>`).join("")}
        </div></div>
    </fieldset>
    <p class="rapido"><button type="submit" class="secundario">Sem sintomas hoje: salvar</button>
      <span class="nota">Dia sem sintoma também conta: é com ele que o resumo compara a semana antes da menstruação.</span></p>
    ${camposPBAC(reg?.pbac)}
    <div class="linha"><div><label for="analgesicos">Comprimidos para dor hoje <span class="nota">(cólica, cabeça; opcional)</span></label>
      <input id="analgesicos" name="analgesicos" type="number" min="0" max="20" inputmode="numeric" value="${reg?.analgesicos || ""}"></div></div>
    <label class="caixa"><input type="checkbox" name="atrapalhou" ${reg?.atrapalhou ? "checked" : ""}> Hoje os sintomas me fizeram faltar, parar ou deixar de fazer algo (trabalho, estudo, casa, família)</label>
    ${ia}
    ${campos}
    <button type="submit">Salvar o dia</button>
    <p id="salvo" aria-live="polite"></p>
  </form>
  <p>Dias registrados: ${db.lerDiario().length}. <a href="#/relatorio">Ver o resumo</a> · <a href="#/folha">Imprimir diário em papel</a></p>
  <details><summary>Lembrete diário na agenda</summary>
    <p>Baixe um evento que se repete todo dia na agenda do seu celular. O título é só "Diário (1 minuto)",
    para não aparecer nada de saúde na tela bloqueada.</p>
    <div class="linha"><div><label for="hora-lembrete">Horário</label>
      <input id="hora-lembrete" type="time" value="21:00"></div></div>
    <button type="button" class="secundario" data-acao="lembrete">Baixar lembrete (.ics)</button>
  </details>
  <details><summary>Seus dados</summary>
    <p>Ficam só neste aparelho, sem cookies e sem cadastro. Faça uma cópia para não perder.</p>
    <p class="nota">Os arquivos baixados saem sem a senha do diário: guarde em lugar seguro.</p>
    <button type="button" class="secundario" data-acao="exportar">Baixar cópia</button>
    <button type="button" class="secundario" data-acao="planilha">Baixar planilha (Excel)</button>
    <button type="button" class="secundario" data-acao="fhir">Baixar para prontuário (FHIR)</button>
    <p class="nota">O arquivo FHIR é o formato padrão de troca de dados de saúde: sintomas com códigos HPO,
    sem seu nome. Entregue só a quem for cuidar de você.</p>
    <label class="botao secundario">Restaurar cópia <input type="file" id="importar" accept="application/json" hidden></label>
    <button type="button" class="perigo" data-acao="apagar">Apagar tudo</button>
  </details>
  ${painelSenha()}`;
}

/** Lembrete de cópia, com o botão ali mesmo para não mandar a pessoa procurar. */
function avisoCopia() {
  let ultima: string | null = null;
  try {
    ultima = localStorage.getItem(CHAVE_COPIA);
  } catch {
    /* navegador sem armazenamento */
  }
  const texto = lembreteCopia(ultima, db.lerDiario().length, hoje());
  if (!texto) return "";
  const iphone = /iPhone|iPad/.test(navigator.userAgent) ? `<p class="nota">${esc(DICA_IPHONE)}</p>` : "";
  return `<div class="aviso" role="status"><p>${esc(texto)}</p>
    <button type="button" class="secundario" data-acao="exportar">Baixar cópia agora</button>${iphone}</div>`;
}

// ---------- senha do diário ----------

function painelSenha() {
  if (db.temSenha())
    return `<details><summary>Senha do diário (ligada)</summary>
    <p>O diário fica cifrado neste aparelho e só abre com a sua senha.</p>
    <button type="button" class="secundario" data-acao="trancar">Trancar agora</button>
    <button type="button" class="secundario" data-acao="tirar-senha">Tirar a senha</button>
  </details>`;
  return `<details><summary>Proteger o diário com senha</summary>
    <p>Para quem divide o celular. O diário fica cifrado e só abre com a senha.
    <strong>Se esquecer a senha, não tem como recuperar</strong>: baixe uma cópia antes.</p>
    <form id="form-senha-nova" class="linha">
      <div><label for="pin-novo">Senha (4 a 8 números; 6 ou mais protege melhor)</label>
        <input id="pin-novo" name="pin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" autocomplete="new-password" required></div>
      <div><label for="pin-confirma">Repita a senha</label>
        <input id="pin-confirma" name="confirma" type="password" inputmode="numeric" pattern="[0-9]{4,8}" autocomplete="new-password" required></div>
      <button type="submit">Ligar a senha</button>
    </form>
    <p id="aviso-senha" role="alert"></p>
  </details>`;
}

function telaTrancada() {
  return `
  <h1>Diário trancado</h1>
  <p>Digite a sua senha para abrir o diário. O atlas e os sinais de alerta continuam abertos para todos.</p>
  <form id="form-destrancar" class="linha">
    <div><label for="pin">Senha</label>
      <input id="pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" autocomplete="current-password" required></div>
    <button type="submit">Abrir</button>
  </form>
  <p id="aviso-senha" role="alert"></p>
  <details><summary>Esqueci a senha</summary>
    <p>A senha não fica guardada em lugar nenhum, então não dá para recuperar. Você pode apagar o diário
    deste aparelho e começar de novo (ou restaurar uma cópia que tenha baixado antes).</p>
    <button type="button" class="perigo" data-acao="apagar">Apagar o diário e a senha</button>
  </details>`;
}

function grade(registros: Registro[]) {
  if (!registros.length) return "";
  const ultimos = registros.slice(-90);
  const ids = sintomasRegistrados(ultimos, { idade: 0 }).slice(0, 10).map((s) => s.id);
  const w = 6;
  const linhas = ["fluxo", ...ids];
  const altura = linhas.length * 18 + 20;
  const largura = 170 + ultimos.length * w;
  const cor = (v: number, fluxo: boolean) =>
    v === 0 ? "#f1ece6" : fluxo ? ["#f1ece6", "#f4c7c3", "#e8867f", "#c9473f", "#8f1d16"][v] : ["#f1ece6", "#d9c9f0", "#a487d6", "#6b44b0"][v];
  let svg = `<svg viewBox="0 0 ${largura} ${altura}" role="img" aria-label="Mapa dos últimos ${ultimos.length} dias: cada linha é um sintoma, cada coluna é um dia; mais escuro é mais forte">`;
  linhas.forEach((id, li) => {
    const nome = id === "fluxo" ? "Menstruação" : sintomaPorId.get(id)!.nome;
    svg += `<text x="0" y="${li * 18 + 13}" font-size="10">${esc(nome.slice(0, 28))}</text>`;
    ultimos.forEach((r, di) => {
      const v = id === "fluxo" ? r.fluxo : r.sintomas[id] ?? 0;
      svg += `<rect x="${170 + di * w}" y="${li * 18 + 3}" width="${w - 1}" height="14" fill="${cor(Math.max(0, Math.min(id === "fluxo" ? 4 : 3, Math.round(Number(v) || 0))), id === "fluxo")}"><title>${esc(r.data)}: ${esc(v)}</title></rect>`;
    });
  });
  svg += `<text x="170" y="${altura - 3}" font-size="9">${esc(ultimos[0].data)}</text>`;
  svg += `<text x="${largura}" y="${altura - 3}" font-size="9" text-anchor="end">${esc(ultimos.at(-1)!.data)}</text></svg>`;
  return `<figure class="grade">${svg}<figcaption>Cada coluna é um dia. Mais escuro é mais forte.</figcaption></figure>`;
}

function relatorio() {
  const p = db.lerPerfil();
  if (!p) return `<h1>Resumo</h1><p>Preencha "Sobre você" no <a href="#/diario">diário</a> primeiro.</p>`;
  const regs = db.lerDiario();
  const av = avaliar(regs, p);
  const nivel = { vale_conversar: "Vale conversar na consulta", fique_de_olho: "Fique de olho" };
  const alarmesHtml = av.alarmes.length
    ? `<section class="alerta-caixa" role="alert"><h2>Atenção primeiro</h2><ul>${av.alarmes.map((a) => `<li>${esc(a.mensagem)}</li>`).join("")}</ul></section>`
    : "";
  const hip = av.hipoteses.length
    ? av.hipoteses
        .map(
          (h) => `<article class="hipotese ${h.nivel}">
        <h3>${esc(h.quadro.nome_simples)} <small>${esc(h.quadro.nome)}</small></h3>
        <p class="tag">${nivel[h.nivel]}${h.preliminar ? " · preliminar" : ""}</p>
        <p><strong>Por quê:</strong> ${h.sinais.map((s) => esc(sintomaPorId.get(s.sintoma)!.nome)).join(", ")}.</p>
        ${h.observacao ? `<p class="nota">${esc(h.observacao)}</p>` : ""}
        <p><strong>Próximo passo:</strong> ${esc(h.quadro.proximos_passos[0])}</p>
        <p><a href="#/atlas/quadro/${h.quadro.id}">Entender este quadro</a> · Fonte: ${fonteHtml(h.quadro.fontes[0])}</p>
      </article>`,
        )
        .join("")
    : `<p>Nenhuma hipótese com os dados atuais. ${regs.length < 40 ? "Continue o diário: o ideal são 2 ou 3 ciclos." : ""}</p>`;
  const corpo = `<section class="trinta" aria-labelledby="t-trinta"><h2 id="t-trinta">Em 30 segundos</h2>
    <p class="nota">Para falar logo no começo da consulta.</p>
    <ul>${emTrintaSegundos(av, p, regs).map((f) => `<li>${esc(f)}</li>`).join("")}</ul></section>
  ${alarmesHtml}
  ${av.avisos.map((a) => `<p class="aviso">${esc(a)}</p>`).join("")}
  ${grade(regs)}
  ${regs.length ? `<p class="nota" id="cobertura"><strong>Qualidade do diário:</strong> ${esc(fraseCobertura(cobertura(regs, hoje())))}</p>` : ""}
  ${blocoPiora(regs)}
  ${blocoCicloMedio(regs)}
  ${blocoNovos(regs)}
  ${blocoDesde(regs)}
  ${blocoTendencia(regs)}
  ${blocoImpacto(regs)}
  ${blocoRegularidade(av.ciclos, p)}
  ${blocoRastreio(p)}
  ${blocoRemedio(av.ciclos, regs)}
  ${blocoCefaleia(regs)}
  ${blocoTratamento(regs, p)}
  <h2 id="t-hip">Hipóteses para conversar</h2>
  <p class="nota">Não é diagnóstico. São quadros que combinam com o que você registrou, seguindo regras publicadas com fonte.</p>
  ${hip}
  <section aria-labelledby="t-perg"><h2 id="t-perg">Perguntas para a consulta</h2>
    <ul>${perguntasSugeridas(av).map((q) => `<li>${esc(q)}</li>`).join("")}</ul>
    <form id="form-perguntas">
      <label for="perguntas">Suas perguntas, uma por linha</label>
      <textarea id="perguntas" name="perguntas" rows="4">${esc((p.perguntas ?? []).join("\n"))}</textarea>
      <button type="submit" class="secundario">Guardar perguntas</button>
    </form>
    <p class="nota">Elas entram no texto abaixo, antes das sugeridas.</p>
  </section>
  <h2 id="t-texto">Texto para levar</h2>
  <pre id="resumo">${esc(resumoTexto(av, p, regs))}</pre>
  <button type="button" data-acao="imprimir">Imprimir ou salvar em PDF</button>
  <button type="button" class="secundario" data-acao="copiar">Copiar texto</button>`;
  return `
  <h1>Resumo para a consulta</h1>
  ${ouvir()}
  ${navIndice(indice(corpo))}
  ${corpo}`;
}

/** Preventivo e mamografia: quando é o próximo, pelas diretrizes do INCA. */
function blocoRastreio(p: Perfil) {
  const r = p.rastreio ?? {};
  const itens = rastreio(p.idade, r, hoje());
  return `<section aria-labelledby="t-rastreio"><h2 id="t-rastreio">Preventivo e mamografia</h2>
    <ul>${itens.map((i) => `<li class="rastreio ${i.situacao}"><strong>${esc(i.exame)}:</strong> ${esc(i.texto)}</li>`).join("")}</ul>
    <details ${p.rastreio ? "" : "open"}><summary>Quando foram os últimos</summary>
    <form id="form-rastreio">
      <div><label for="ult-prev">Último preventivo</label><input id="ult-prev" name="ultimoPreventivo" type="date" max="${hoje()}" value="${r.ultimoPreventivo ?? ""}"></div>
      <fieldset><legend>Tipo do preventivo</legend>
        <label><input type="radio" name="tipoPreventivo" value="papanicolau" ${r.tipoPreventivo !== "dna_hpv" ? "checked" : ""}> Papanicolau (lâmina)</label>
        <label><input type="radio" name="tipoPreventivo" value="dna_hpv" ${r.tipoPreventivo === "dna_hpv" ? "checked" : ""}> Teste de DNA-HPV</label></fieldset>
      <div><label for="prev-normais">Quantos papanicolau normais seguidos</label><input id="prev-normais" name="preventivosNormais" type="number" min="0" max="20" inputmode="numeric" value="${r.preventivosNormais ?? ""}"></div>
      <div><label for="ult-mamo">Última mamografia</label><input id="ult-mamo" name="ultimaMamografia" type="date" max="${hoje()}" value="${r.ultimaMamografia ?? ""}"></div>
      <button type="submit" class="secundario">Guardar</button>
    </form></details>
    <p class="nota">Para quem não tem sintoma. Caroço na mama ou sangramento fora de hora não esperam a data: procure a UBS.
    Diretrizes do INCA para o colo do útero (2025) e do Ministério da Saúde para a mama (2025).</p></section>`;
}

/** Quanto remédio para dor cada ciclo pediu. */
function blocoRemedio(ciclos: Parameters<typeof resumoAnalgesicos>[0], regs: Registro[]) {
  const r = resumoAnalgesicos(ciclos);
  if (!r) return "";
  const colica = fraseColica(colicaResistente(regs));
  return `<section aria-labelledby="t-remedio"><h2 id="t-remedio">Remédio para dor</h2>
    <p>${esc(fraseAnalgesicos(r))}</p>${colica ? `<p class="aviso">${esc(colica)}</p>` : ""}</section>`;
}

/** Há quanto tempo cada sintoma aparece moderado ou forte, ciclo após ciclo. */
function blocoDesde(regs: Registro[]) {
  const p = sintomasPersistentes(regs);
  if (!p.length) return "";
  const itens = p
    .map((s) => `<li><strong>${esc(s.nome)}</strong>: ${s.ciclos} ciclos seguidos, desde ${esc(mesAno(s.desde))}</li>`)
    .join("");
  return `<section aria-labelledby="t-desde"><h2 id="t-desde">Há quanto tempo</h2>
    <p>Moderado ou forte em todos os ciclos recentes. É a resposta para "desde quando?" na consulta.</p><ul>${itens}</ul></section>`;
}

/** Sintoma que nunca tinha aparecido e surgiu nos últimos dois ciclos. */
function blocoNovos(regs: Registro[]) {
  const frase = fraseNovos(sintomasNovos(regs));
  if (!frase) return "";
  return `<section aria-labelledby="t-novos"><h2 id="t-novos">Sintoma novo</h2><p class="aviso">${esc(frase)}</p></section>`;
}

/** Os sintomas estão piorando ou melhorando ao longo dos meses. */
function blocoTendencia(regs: Registro[]) {
  const t = tendencia(regs);
  const frase = fraseTendencia(t);
  if (!t || !frase) return "";
  return `<section aria-labelledby="t-tendencia"><h2 id="t-tendencia">Ao longo dos meses</h2>
    <p${t.direcao === "piorando" ? ' class="aviso"' : ""}>${esc(frase)}</p></section>`;
}

/** Dias em que os sintomas atrapalharam a vida (critério de prejuízo do DSM-5). */
function blocoImpacto(regs: Registro[]) {
  const i = interferencia(regs);
  const frase = i && fraseInterferencia(i);
  if (!frase) return "";
  return `<section aria-labelledby="t-impacto"><h2 id="t-impacto">Quanto os sintomas atrapalham</h2><p>${esc(frase)}</p>
    <p class="nota">Conte isso na consulta: prejuízo no dia a dia é parte do critério do TDPM (DSM-5) e motivo para investigar dor forte.</p></section>`;
}

/** Os 3 sintomas que mais mudam entre a semana antes e a semana depois da menstruação. */
function blocoPiora(regs: Registro[]) {
  const d = maisPioramAntes(regs);
  if (!d.length) return "";
  return `<section aria-labelledby="t-piora"><h2 id="t-piora">O que mais piora antes da menstruação</h2>
    <ol>${d.map((x) => `<li>${esc(fraseDestaque(x))}</li>`).join("")}</ol>
    <p class="nota">Média de 0 (nada) a 3 (forte) na semana antes e na semana depois, em pelo menos 2 ciclos.</p></section>`;
}

/** O ciclo médio dos sintomas que mais pioram: alinhado pelo 1º dia da menstruação. */
function blocoCicloMedio(regs: Registro[]) {
  const linhas = maisPioramAntes(regs).map((d) => ({ nome: d.nome, l: cicloMedio(regs, d.id) }));
  if (!linhas.length) return "";
  const dias = deslocamentos();
  const celula = (m: number | null) =>
    m === null ? `<td class="n-vazio">–</td>` : `<td class="n${Math.round(m)}">${String(m).replace(".", ",")}</td>`;
  return `<section aria-labelledby="t-ciclo-medio"><h2 id="t-ciclo-medio">O ciclo médio</h2>
    <p>Cada coluna é um dia contado a partir do 1º dia da menstruação, com a média de todos os ciclos anotados. Assim a semana antes cai sempre no mesmo lugar, mesmo quando os ciclos têm tamanhos diferentes.</p>
    <div class="rolar" role="region" aria-label="Tabela do ciclo médio (arraste para os lados)" tabindex="0"><table class="tabela-ciclo">
      <caption>De 0 (nada) a 3 (forte). Traço: menos de 2 ciclos anotados naquele dia.</caption>
      <thead><tr><th scope="col">Sintoma</th>${dias.map((d) => `<th scope="col">${rotuloDia(d)}</th>`).join("")}</tr></thead>
      <tbody>${linhas.map(({ nome, l }) => `<tr><th scope="row">${esc(nome)}</th>${l.medias.map(celula).join("")}</tr>`).join("")}</tbody>
    </table></div></section>`;
}

/** Dor de cabeça que segue a menstruação (ICHD-3). */
function blocoCefaleia(regs: Registro[]) {
  const frase = fraseCefaleia(cefaleiaMenstrual(regs));
  if (!frase) return "";
  return `<section aria-labelledby="t-cabeca"><h2 id="t-cabeca">Dor de cabeça e menstruação</h2>
    <p>${esc(frase)}</p>
    <p class="nota">Critério do apêndice A1.1 da Classificação Internacional das Cefaleias (ICHD-3, 2018). Não é diagnóstico.</p></section>`;
}

/** Antes e depois do tratamento: o que a própria pessoa anotou, para ver com o médico se está funcionando. */
function blocoTratamento(regs: Registro[], p: Perfil) {
  const t = p.tratamento;
  const c = t ? compararTratamento(regs, t.inicio) : null;
  const seta = { melhorou: "melhorou", piorou: "piorou", parecido: "parecido" };
  const tabela = (c: Comparacao) => `<table class="tabela-tratamento">
    <caption>Média de 0 (nada) a 3 (forte). ${c.diasAntes} dias anotados antes, ${c.diasDepois} depois.</caption>
    <thead><tr><th scope="col">Sintoma</th><th scope="col">Antes</th><th scope="col">Depois</th><th scope="col">Como ficou</th></tr></thead>
    <tbody>${c.sintomas
      .map((s) => `<tr class="${s.direcao}"><th scope="row">${esc(s.nome)}</th><td>${s.antes.toFixed(1).replace(".", ",")}</td><td>${s.depois.toFixed(1).replace(".", ",")}</td><td>${seta[s.direcao]}</td></tr>`)
      .join("")}</tbody></table>`;
  return `<section aria-labelledby="t-trat"><h2 id="t-trat">Antes e depois do tratamento</h2>
    <p>Começou um remédio, pílula, DIU, terapia ou outra mudança? Diga quando. O app compara a média de cada sintoma
    nos dias antes (até 90) com os dias depois. Ajuda você e o médico a ver se está funcionando.</p>
    <form id="form-tratamento" class="linha-form">
      <div><label for="trat-inicio">Comecei em</label><input id="trat-inicio" name="inicio" type="date" value="${t?.inicio ?? ""}"></div>
      <div><label for="trat-nome">O quê (opcional)</label><input id="trat-nome" name="nome" type="text" maxlength="60" value="${esc(t?.nome ?? "")}"></div>
      <button type="submit" class="secundario">${t ? "Atualizar" : "Comparar"}</button>
    </form>
    ${t && !c ? `<p class="nota">Ainda faltam dias: são precisos pelo menos 7 dias anotados antes e 7 depois.</p>` : ""}
    ${c ? (c.sintomas.length ? tabela(c) : "<p>Nenhum sintoma anotado nesse período.</p>") : ""}
    ${c ? `<p class="nota">Muitos tratamentos levam de 1 a 3 ciclos para fazer efeito. Não pare nem mude remédio sem falar com quem receitou.</p>` : ""}
  </section>`;
}

/** Como o ciclo se compara aos parâmetros de sangramento normal da FIGO (2018). */
function blocoRegularidade(ciclos: Parameters<typeof avaliarRegularidade>[0], p: Perfil) {
  if (p.usaHormonio) return "";
  const r = avaliarRegularidade(ciclos, p.idade);
  if (!r) return `<p class="nota">Com 3 ciclos completos no diário, aparece aqui se o seu ciclo está dentro do esperado.</p>`;
  return `<section aria-labelledby="t-ciclo"><h2 id="t-ciclo">Seu ciclo</h2>
    <p>Últimos ${r.ciclosUsados} ciclos: duram em geral <strong>${r.mediana} dias</strong> e variam
    <strong>${r.variacao} dias</strong> entre o mais curto e o mais longo.</p>
    ${r.achados.length ? `<ul>${r.achados.map((a) => `<li>${esc(a)}</li>`).join("")}</ul><p>Vale mostrar isso na consulta.</p>` : "<p>Dentro do esperado: de 24 a 38 dias, com pouca variação.</p>"}
    <p class="nota">Parâmetros de sangramento normal da FIGO (Munro et al., 2018).</p></section>`;
}

/** Folha de papel para quem não tem celular, ou prefere anotar à mão. Um mês por folha. */
const ddmm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

/** Lembra quando vem a próxima menstruação e, principalmente, a semana antes, que é a que mais importa anotar. */
function avisoPrevisao(p: Perfil | null) {
  if (p?.usaHormonio) return "";
  const prev = preverProxima(encontrarCiclos(db.lerDiario()), hoje());
  if (!prev) return "";
  const naSemana = hoje() >= prev.semanaAntes[0] && hoje() <= prev.semanaAntes[1];
  return `<p class="previsao" role="status">
    Próxima menstruação: por volta de <strong>${ddmm(prev.proxima)}</strong> (entre ${ddmm(prev.cedo)} e ${ddmm(prev.tarde)}).
    ${naSemana ? "<strong>Você está na semana antes dela:</strong> é a semana que mais ajuda a separar TPM de outros quadros. Tente anotar todos os dias." : `A semana antes, de ${ddmm(prev.semanaAntes[0])} a ${ddmm(prev.semanaAntes[1])}, é a que mais importa anotar.`}
    ${prev.irregular ? "Seus ciclos variam mais de 7 dias, então a data é incerta. Essa variação também é uma informação para a consulta." : ""}
    <span class="nota">Não serve para evitar gravidez.</span>
    <button type="button" class="secundario" data-acao="previsao-agenda">Pôr na agenda do celular</button></p>
    ${blocoRecado(prev)}`;
}

/** Recado opcional para quem mora junto, com a semana prevista e o que costuma piorar. */
function blocoRecado(prev: ReturnType<typeof preverProxima>) {
  const texto = recadoFamilia(prev, maisPioramAntes(db.lerDiario()));
  if (!texto) return "";
  return `<details class="recado"><summary>Avisar quem mora com você</summary>
    <p>${esc(texto)}</p>
    <p><a href="${esc(linkWhatsApp(texto))}" target="_blank" rel="noopener">Mandar pelo WhatsApp <span class="nota">(abre o WhatsApp)</span></a> <span class="nota">(você escolhe para quem; nada é enviado sozinho)</span></p></details>`;
}

/** Contagem opcional pela escala PBAC: mede o sangramento em vez de só "achar" que foi forte. */
function camposPBAC(c?: ContagemPBAC) {
  const num = (nome: string, rotulo: string, valor = 0) =>
    `<div><label for="${nome}">${rotulo}</label><input id="${nome}" name="${nome}" type="number" min="0" max="50" inputmode="numeric" value="${valor || ""}"></div>`;
  const linha = (tipo: "externo" | "interno", titulo: string) => `
      <p class="pbac-titulo">${titulo}</p>
      <div class="linha">
        ${num(`pbac-${tipo}-0`, "Pouco manchado", c?.[tipo][0])}
        ${num(`pbac-${tipo}-1`, "Até a metade", c?.[tipo][1])}
        ${num(`pbac-${tipo}-2`, "Encharcado", c?.[tipo][2])}
      </div>`;
  return `
    <details class="pbac" ${c ? "open" : ""}><summary>Medir o sangramento (escala PBAC, opcional)</summary>
      <p class="nota">Nos dias de menstruação, conte quantos absorventes usou e como estavam ao trocar.
      Somando o ciclo, mais de ${LIMITE_PBAC} pontos indica sangramento intenso (Higham et al., 1990),
      que pode causar anemia e merece conversa na UBS. Coletor menstrual não entra nesta escala.</p>
      ${linha("externo", "Absorventes comuns")}
      ${linha("interno", "Absorventes internos")}
      <div class="linha">
        ${num("pbac-coagulos-p", "Coágulos pequenos", c?.coagulosPequenos)}
        ${num("pbac-coagulos-g", "Coágulos grandes (maiores que uma moeda)", c?.coagulosGrandes)}
        ${num("pbac-vazamentos", "Vezes que vazou", c?.vazamentos)}
      </div>
    </details>`;
}

function lerPBAC(d: FormData): ContagemPBAC | undefined {
  const n = (k: string) => Math.max(0, Math.floor(Number(d.get(k) || 0))) || 0;
  const c: ContagemPBAC = {
    externo: [n("pbac-externo-0"), n("pbac-externo-1"), n("pbac-externo-2")],
    interno: [n("pbac-interno-0"), n("pbac-interno-1"), n("pbac-interno-2")],
    coagulosPequenos: n("pbac-coagulos-p"),
    coagulosGrandes: n("pbac-coagulos-g"),
    vazamentos: n("pbac-vazamentos"),
  };
  return pontosPBAC(c) > 0 ? c : undefined;
}

function folha() {
  const dias = Array.from({ length: 31 }, (_, i) => i + 1);
  const cab = dias.map((d) => `<th scope="col">${d}</th>`).join("");
  const vazias = dias.map(() => "<td></td>").join("");
  const linhas = linhasFolha()
    .map((l) => `<tr><th scope="row">${esc(l.nome)}</th>${vazias}</tr>`)
    .join("");
  return `
  <div class="folha">
  <h1>Diário em papel</h1>
  <p class="nao-imprimir">Sem celular, ou prefere anotar à mão? Imprima uma folha por mês e preencha um número por dia.
  Leve à consulta junto com o resumo, ou passe para o <a href="#/diario">diário do app</a> depois: as notas são as mesmas.</p>
  <button type="button" data-acao="imprimir">Imprimir a folha</button>
  <p class="cabecalho-folha">Nome: ______________________ &nbsp; Mês/ano: ________ &nbsp; Idade: ____ &nbsp; Usa anticoncepcional hormonal? ( ) sim ( ) não</p>
  <p class="legenda">${esc(LEGENDA_FLUXO)}<br>${esc(LEGENDA_SINTOMA)}</p>
  <div class="tabela-rolavel" tabindex="0" role="region" aria-label="Tabela do mês">
  <table class="tabela-folha">
    <caption>Um número por dia. Deixe em branco o dia que não anotar.</caption>
    <thead><tr><th scope="col">Dia do mês</th>${cab}</tr></thead>
    <tbody><tr class="linha-fluxo"><th scope="row">Menstruação (0 a 4)</th>${vazias}</tr>${linhas}</tbody>
  </table>
  </div>
  <p class="legenda">Não é diagnóstico. Sinais de alarme (sangramento muito forte, desmaio, dor muito forte, pensamentos de se machucar): procure ajuda no mesmo dia.</p>
  </div>`;
}

function naoAchou() {
  return `<h1>Página não encontrada</h1><p><a href="#/">Voltar ao início</a></p>`;
}

// ---------- roteamento e eventos ----------

function rota() {
  const [caminho] = location.hash.replace(/^#/, "").split("?");
  const partes = caminho.split("/").filter(Boolean);
  let html: string;
  if (!partes.length) html = inicio();
  else if (partes[0] === "atlas" && partes[1] === "quadro") html = paginaQuadro(partes[2]);
  else if (partes[0] === "atlas" && partes[1] === "sintoma") html = paginaSintoma(partes[2]);
  else if (partes[0] === "atlas") html = atlas();
  else if (partes[0] === "alarmes") html = alarmes();
  else if (["diario", "relatorio", "folha"].includes(partes[0]) && db.trancado()) html = telaTrancada();
  else if (partes[0] === "diario") html = diario();
  else if (partes[0] === "relatorio") html = relatorio();
  else if (partes[0] === "folha") html = folha();
  else html = naoAchou();
  speechSynthesis?.cancel();
  app.innerHTML = html;
  const h1 = app.querySelector("h1");
  document.title = `${h1?.textContent ?? ""} · Não é só TPM`;
  h1?.setAttribute("tabindex", "-1");
  h1?.focus();
  document.querySelectorAll("nav a").forEach((a) =>
    a.toggleAttribute("aria-current", (a as HTMLAnchorElement).hash.split("/")[1] === (partes[0] ?? "")),
  );
}

app.addEventListener("input", (e) => {
  const t = e.target as HTMLInputElement;
  if (t.id === "busca") {
    const q = t.value.trim().toLowerCase();
    app.querySelectorAll<HTMLElement>("#lista-quadros li").forEach((li) => (li.hidden = !!q && !li.dataset.busca!.includes(q)));
    app.querySelectorAll<HTMLElement>("#lista-sintomas li").forEach((li) => (li.hidden = !!q && !li.textContent!.toLowerCase().includes(q)));
  }
  if (t.id === "data") location.hash = `#/diario?data=${t.value}`;
});

app.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target as HTMLFormElement;
  const d = new FormData(f);
  const aviso = (t: string) => (app.querySelector("#aviso-senha")!.textContent = t);
  if (f.id === "form-destrancar") {
    aviso("Abrindo...");
    db.destrancar(String(d.get("pin"))).then((ok) => (ok ? rota() : aviso("Senha errada. Tente de novo.")));
  }
  if (f.id === "form-senha-nova") {
    if (d.get("pin") !== d.get("confirma")) return void aviso("As duas senhas não batem.");
    aviso("Cifrando...");
    db.ativarSenha(String(d.get("pin"))).then(rota, (erro: Error) => aviso(erro.message));
  }
  if (f.id === "form-rastreio") {
    const txt = (k: string) => String(d.get(k) ?? "") || undefined;
    const normais = d.get("preventivosNormais");
    db.salvarPerfil({
      ...db.lerPerfil()!,
      rastreio: {
        ultimoPreventivo: txt("ultimoPreventivo"),
        tipoPreventivo: (txt("tipoPreventivo") as TipoPreventivo) ?? "papanicolau",
        preventivosNormais: normais ? Math.max(0, Math.round(Number(normais))) : undefined,
        ultimaMamografia: txt("ultimaMamografia"),
      },
    });
    rota();
  }
  if (f.id === "form-perguntas") {
    const perguntas = perguntasProprias(String(d.get("perguntas") ?? ""));
    db.salvarPerfil({ ...db.lerPerfil()!, perguntas: perguntas.length ? perguntas : undefined });
    rota();
  }
  if (f.id === "form-tratamento") {
    const p = db.lerPerfil()!;
    const inicio = String(d.get("inicio") ?? "");
    const nome = String(d.get("nome") ?? "").trim();
    db.salvarPerfil({ ...p, tratamento: inicio ? { inicio, nome: nome || undefined } : undefined });
    rota();
  }
  if (f.id === "form-perfil") {
    db.salvarPerfil({
      idade: Number(d.get("idade")),
      idadePrimeiraMenstruacao: d.get("menarca") ? Number(d.get("menarca")) : undefined,
      usaHormonio: d.has("hormonio"),
      gestanteOuPuerperio: d.has("gestante"),
      semMenstruar12Meses: d.has("menopausa"),
      relatoFluxoIntenso: d.has("fluxo"),
      relatoCiclo: (d.get("ciclo") as RelatoCiclo) ?? "nao_sei",
      sintomasPerfil: d.getAll("perfil") as string[],
      alarmes: d.getAll("alarme") as string[],
      tratamento: db.lerPerfil()?.tratamento,
      perguntas: db.lerPerfil()?.perguntas,
      rastreio: db.lerPerfil()?.rastreio,
    });
    const primeiraVez = !db.lerDiario().length;
    Promise.resolve(rota()).then(() =>
      setTimeout(() => {
        const aviso = document.getElementById("perfil-ok");
        if (!aviso) return;
        aviso.hidden = false;
        aviso.textContent = primeiraVez
          ? "Pronto, \"Sobre você\" está guardado. Agora anote o dia de hoje: leva 1 minuto."
          : "Pronto, \"Sobre você\" foi atualizado.";
        aviso.scrollIntoView({ block: "start" });
        document.getElementById("data")?.focus({ preventScroll: true });
      }, 50),
    );
  }
  if (f.id === "form-dia") {
    const sintomas: Record<string, number> = {};
    for (const [k, v] of d.entries()) if (k.startsWith("s-") && Number(v) > 0) sintomas[k.slice(2)] = Number(v);
    const pbac = lerPBAC(d);
    const analgesicos = Math.min(20, Math.max(0, Math.round(Number(d.get("analgesicos")) || 0)));
    db.salvarRegistro({
      data: String(d.get("data")),
      fluxo: Number(d.get("fluxo") ?? 0),
      sintomas,
      ...(pbac ? { pbac } : {}),
      ...(analgesicos ? { analgesicos } : {}),
      ...(d.get("atrapalhou") ? { atrapalhou: true } : {}),
    });
    // Pede ao navegador para não apagar o diário quando faltar espaço (sem pergunta na maioria dos navegadores).
    navigator.storage?.persist?.().catch(() => undefined);
    const salvo = app.querySelector("#salvo")!;
    const frase = fraseSalvo(db.lerDiario(), String(d.get("data")));
    salvo.textContent = frase;
    const ontem = somarDias(String(d.get("data")), -1);
    if (!db.lerDiario().some((r) => r.data === ontem)) {
      salvo.innerHTML = `${esc(frase)} <a href="#/diario?data=${ontem}">Preencher o dia anterior</a>`;
    }
  }
});

app.addEventListener("change", async (e) => {
  const t = e.target as HTMLInputElement;
  if (t.id === "importar" && t.files?.[0]) {
    try {
      db.importar(await t.files[0].text());
      rota();
    } catch {
      alert("Arquivo inválido.");
    }
  }
});

app.addEventListener("click", async (e) => {
  const atalho = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[data-rolar]");
  if (atalho) {
    // o app usa o # para as telas: rola até a parte sem trocar de tela
    e.preventDefault();
    const alvo = document.getElementById(atalho.dataset.rolar!);
    alvo?.setAttribute("tabindex", "-1");
    alvo?.scrollIntoView({ behavior: "smooth", block: "start" });
    alvo?.focus({ preventScroll: true });
    return;
  }
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-acao]");
  if (!b) return;
  const acao = b.dataset.acao;
  if (acao === "ouvir") {
    if (speechSynthesis.speaking) return speechSynthesis.cancel();
    const fala = new SpeechSynthesisUtterance(
      [...app.querySelectorAll("h1,h2,h3,p,li")].map((n) => n.textContent).join(". "),
    );
    fala.lang = "pt-BR";
    speechSynthesis.speak(fala);
  }
  if (acao === "imprimir") print();
  if (acao === "trancar") {
    await db.trancar();
    rota();
  }
  if (acao === "tirar-senha" && confirm("Tirar a senha? O diário volta a ficar sem cifra neste aparelho.")) {
    await db.tirarSenha();
    rota();
  }
  if (acao === "copiar") {
    await navigator.clipboard.writeText(app.querySelector("#resumo")!.textContent!);
    b.textContent = "Copiado";
  }
  if (acao === "lembrete") {
    const hora = (app.querySelector("#hora-lembrete") as HTMLInputElement).value || "21:00";
    const url = `${location.origin}${location.pathname}#/diario`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lembreteDiarioIcs(hora, hoje(), url)], { type: "text/calendar;charset=utf-8" }));
    a.download = "lembrete-diario.ics";
    a.click();
  }
  if (acao === "previsao-agenda") {
    const prev = preverProxima(encontrarCiclos(db.lerDiario()), hoje());
    if (!prev) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([previsaoIcs(prev, `${location.origin}${location.pathname}#/diario`)], { type: "text/calendar;charset=utf-8" }));
    a.download = "proximo-ciclo.ics";
    a.click();
  }
  if (acao === "fhir") {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(diarioEmFhir(db.lerDiario()), null, 2)], { type: "application/fhir+json" }));
    a.download = `diario-fhir-${hoje()}.json`;
    a.click();
  }
  if (acao === "planilha") {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([diarioEmCsv(db.lerDiario())], { type: "text/csv;charset=utf-8" }));
    a.download = `diario-${hoje()}.csv`;
    a.click();
  }
  if (acao === "exportar") {
    try {
      localStorage.setItem(CHAVE_COPIA, hoje());
    } catch {
      /* segue sem lembrar */
    }
    document.querySelectorAll("[data-acao=exportar]").forEach((b) => b.closest(".aviso")?.remove());
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([db.exportar()], { type: "application/json" }));
    a.download = `nao-e-so-tpm-${hoje()}.json`;
    a.click();
  }
  if (acao === "apagar" && confirm("Apagar todo o diário deste aparelho?")) {
    db.apagarTudo();
    rota();
  }
  if (acao === "ia" && IA_URL) {
    const saida = app.querySelector("#saida-ia")!;
    saida.textContent = "Lendo...";
    try {
      const r = await fetch(`${IA_URL}/api/mapear`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ texto: (app.querySelector("#texto-ia") as HTMLTextAreaElement).value }),
      }).then((x) => x.json());
      if (!r.ok) return void (saida.textContent = r.motivo);
      const alarmesIa = (r.alarmes as string[]).map((id) => ALARMES.find((a) => a.id === id)!);
      saida.innerHTML =
        alarmesIa.map((a) => `<p class="alerta-caixa" role="alert">${esc(a.mensagem)}</p>`).join("") +
        (r.sugestoes.length
          ? `<p>Sugestões (confira e marque abaixo):</p><ul>${r.sugestoes
              .map(
                (s: { sintoma: string; intensidade: number | null; trecho: string }) =>
                  `<li><button type="button" class="secundario" data-acao="aplicar" data-sintoma="${esc(s.sintoma)}" data-valor="${s.intensidade ?? 1}">Marcar</button>
                  ${esc(sintomaPorId.get(s.sintoma)?.nome)}: ${ESCALA[s.intensidade ?? 1]} <span class="nota">("${esc(s.trecho)}")</span></li>`,
              )
              .join("")}</ul>`
          : "<p>Nenhum item do catálogo reconhecido.</p>");
    } catch {
      saida.textContent = "Não consegui falar com a IA. Marque os itens na lista.";
    }
  }
  if (acao === "aplicar") {
    const campo = app.querySelector<HTMLInputElement>(`input[name="s-${b.dataset.sintoma}"][value="${b.dataset.valor}"]`);
    if (campo) {
      campo.checked = true;
      b.textContent = "Marcado";
    }
  }
});

window.addEventListener("hashchange", rota);
rota();

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
}
