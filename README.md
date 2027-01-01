# Não é só TPM

**Use agora:** https://xdayne.github.io/nao-e-so-tpm/

[![CI](https://github.com/xdayne/nao-e-so-tpm/actions/workflows/ci.yml/badge.svg)](https://github.com/xdayne/nao-e-so-tpm/actions/workflows/ci.yml)

> Cólica que não passa, humor que vira do avesso, cansaço que não melhora.
> Muita coisa que chamam de "TPM" tem outro nome, e tem tratamento.

Atlas aberto e diário de sintomas que ajudam a reconhecer quadros que se confundem com TPM
ou "mudança de humor" e dizem **o que fazer depois**. Por trás, um **catálogo codificado e
aberto**: cada sintoma tem código internacional (HPO) e o código que a UBS usa (CIAP-2), e cada
regra aponta a diretriz de onde veio.

**Não é diagnóstico.** O app organiza o que a pessoa sente para encurtar o caminho até o cuidado.

| Início | Atlas | Diário de 1 minuto |
|---|---|---|
| ![Início](docs/inicio.png) | ![Atlas](docs/atlas.png) | ![Diário](docs/diario.png) |

## O problema

- No mundo, o diagnóstico de endometriose demora em média 7 anos. Cólica forte é tratada como normal.
- O TDPM afeta de 1,8% a 5,8% das mulheres que menstruam (DSM-5-TR) e costuma ser chamado de "TPM forte".
- Tireoide, falta de ferro, SOP e perimenopausa dão cansaço, irritação e tristeza, e são lidos como estresse.
- O que separa esses quadros é **quando** os sintomas aparecem no ciclo e **com quais outros**.
  Quase ninguém registra isso.

## Três portas, um catálogo

1. **Atlas (educação):** página em linguagem simples para cada quadro e cada sintoma: por que se confunde,
   o que fazer, onde procurar no SUS, fontes. Sem login. Serve para escola, agente comunitário,
   estudante e qualquer pessoa.
2. **Diário (uso pessoal):** 1 minuto por dia. Fica **só no aparelho** (localStorage), com cópia de segurança
   em arquivo. Para quem não tem celular, há um **diário em papel** (uma folha A4 por mês, com os mesmos
   sintomas e a mesma escala), pronto para imprimir na UBS ou na escola. Opcional: **medir o sangramento
   com a escala PBAC** (Higham, O'Brien e Shaw, 1990), contando absorventes, coágulos e vazamentos.
   Mais de 100 pontos no ciclo marca "menstruação muito forte" mesmo quando a pessoa achou que era normal,
   o que é comum: quem sempre sangrou muito acha que aquilo é o padrão.
   Com dois ciclos ou mais, o diário **prevê a próxima menstruação** (mediana dos últimos ciclos, com faixa)
   e avisa quando começa a semana antes dela, que é a que mais ajuda a separar TPM de outros quadros.
   Ciclos que variam mais de 7 dias deixam a previsão marcada como incerta. Não serve para evitar gravidez.
   O botão **"Pôr na agenda do celular"** baixa um .ics com dois eventos de dia inteiro: a semana antes (com
   lembrete de manhã) e a faixa provável. Os títulos são neutros ("Semana de anotar", "Ciclo") para não expor
   nada na tela bloqueada.
   Para não esquecer, há um **lembrete diário** que vai para a agenda do próprio celular (.ics que se repete
   todo dia, no horário escolhido), sem servidor e com título neutro ("Diário (1 minuto)"), para não expor
   nada de saúde na tela bloqueada.
   O diário também sai em **planilha** (CSV que abre no Excel e no Google Planilhas): uma linha por dia,
   uma coluna por sintoma com o código HPO, para a médica, para pesquisa ou para a própria pessoa fazer gráficos.
3. **Resumo para a consulta:** mapa dos ciclos, hipóteses para conversar com o porquê e a fonte,
   e lista de sintomas com códigos HPO e CIAP-2. Imprime ou vira PDF.

Acessibilidade: nota 100/100 em todas as páginas na auditoria do
[Acessível](https://github.com/xdayne/acessivel) (axe-core, WCAG); botão "Ouvir esta página" (voz do
próprio aparelho); funciona sem internet depois da primeira visita; navegação por teclado; versão para
impressão.

## O catálogo (`catalogo/`)

Os catálogos públicos de fenótipo foram o ponto de partida. Na versão oficial do HPO (2026-09-01),
os **códigos de sintoma** cobrem bem a saúde da mulher, mas as **ligações sintoma → doença** são de doenças
raras: endometriose tem 5 anotações, SOP tem 7 e TDPM não tem nenhuma. Orphanet é só de doenças raras e o
OMIM é de genética. Este projeto preenche esse vão para as condições comuns.

| Arquivo | Conteúdo |
|---|---|
| `sintomas.json` | 38 sintomas: nome simples, termo técnico, **HPO**, **CIAP-2**, grupo, explicação |
| `quadros.json` | 10 quadros: sinais com peso (1 a 3) e marcação de sinal principal, padrão no ciclo, faixa etária, modificadores por idade, próximos passos, onde procurar, **fontes** |
| `alarmes.json` | 7 sinais de alarme com urgência (agora, hoje, nos próximos dias) |
| `hpo-rotulos.json` | rótulos oficiais dos códigos HPO usados, com a versão; os testes conferem cada código |
| `anotacoes.tsv` | exportação no estilo do `phenotype.hpoa`, para outros projetos e pesquisa |

Quadros da primeira versão: TDPM; piora pré-menstrual de depressão ou ansiedade; endometriose;
adenomiose ou mioma; SOP; hipotireoidismo; hipertireoidismo; falta de ferro por sangramento intenso;
perimenopausa; insuficiência ovariana prematura.

Fontes principais: CID-11 (OMS), DSM-5-TR, ESHRE Endometriosis 2022, Diretriz Internacional de SOP 2023,
NICE NG88 (sangramento intenso), NICE NG23 (menopausa), NICE NG145 (tireoide), STRAW+10,
PSST validado no Brasil (Câmara et al., 2017), questionário WERF EPHect em português (RBGO, 2025).
Os códigos CID-11 (versão MMS) foram conferidos um a um: TDPM GA34.41, endometriose GA10, adenomiose GA11, SOP 5A80.1, hipotireoidismo 5A00, tireotoxicose 5A02, anemia por perda de sangue 3A00.0, transtornos da menopausa e perimenopausa GA30, falência ovariana prematura GA30.6. A piora pré-menstrual de outro transtorno não tem código próprio.

## Como as hipóteses são montadas (`src/motor/`)

Regras fixas, sem IA e sem porcentagem:

1. **Ciclos:** um ciclo começa no 1º dia com fluxo leve ou mais, depois de 10 dias sem sangrar.
2. **Padrão no ciclo** de cada sintoma de humor (modelo do DSM-5-TR e do registro diário DRSP):
   média na semana antes da menstruação contra a média do 4º ao 10º dia.
   - *só pré-menstrual:* antes >= 1,5 e depois <= 0,5, com queda de 70% ou mais;
   - *contínuo com piora:* presente depois (>= 1) e 30% mais forte antes.
3. **Sinais derivados do ciclo:** sangramento intenso (2+ dias intensos ou mais de 7 dias), ciclo irregular
   (menos de 21 dias, mais de 35, ou 45 nos 3 primeiros anos, ou variação de 7+ dias entre ciclos), sem menstruar
   (mais de 90 dias). No 1º ano depois da primeira menstruação, irregularidade é esperada e não conta.
4. **Pontuação por quadro:** soma dos pesos presentes dividida pelos pesos (sinais de apoio contam metade no
   denominador), ajustada pela idade. Exige pelo menos um sinal principal.
   "Vale conversar" a partir de 0,45; "fique de olho" a partir de 0,25.
5. **Regras de idade e fase:** perimenopausa só a partir dos 40; antes disso, o mesmo quadro aponta
   insuficiência ovariana prematura. SOP em adolescente exige ciclo irregular **e** sinal de androgênio.
   Método hormonal desliga a análise de duração do ciclo. Gestação e pós-parto ficam fora do escopo.
6. **Alarmes** passam na frente de tudo (CVV 188, SAMU 192, pronto-socorro, consulta em dias).

**Seu ciclo (FIGO 2018):** com 3 ciclos completos, o resumo compara o ciclo com os parâmetros de sangramento
normal da FIGO (Munro et al., 2018): duração típica (mediana) de 24 a 38 dias, variação de até 7 dias entre o
ciclo mais curto e o mais longo (até 9 entre 18 e 25 anos e entre 42 e 45) e menstruação de até 8 dias. O que
sair do esperado aparece em frases simples na tela e no texto para levar à consulta. É uma descrição, não entra
na pontuação das hipóteses.

Com menos de 2 ciclos completos, hipóteses que dependem do padrão aparecem como **preliminares**.

## Preventivo e mamografia

No resumo, a pessoa anota quando fez o último preventivo (papanicolau ou teste de DNA-HPV) e a última mamografia, e
o app diz se está em dia, atrasado ou quando é o próximo. Segue as Diretrizes do INCA para o colo do útero (2025): DNA-HPV
dos 25 aos 64 anos a cada 5 anos, ou papanicolau anual nas 2 primeiras vezes e depois a cada 3 anos. Para a mama, segue
o Ministério da Saúde (2025): a cada 2 anos dos 50 aos 74, e dos 40 aos 49 a pedido, depois de conversar com o
profissional. Isso também entra no texto da consulta. Muita gente não sabe a faixa de idade nem o intervalo
(`src/motor/rastreio.ts`).

## Quanto os sintomas atrapalham

No diário, uma caixa marca o dia em que os sintomas fizeram a pessoa faltar, parar ou deixar de fazer algo (trabalho,
estudo, casa, família). `src/motor/interferencia.ts` conta esses dias nos últimos 3 ciclos e diz quantos caíram na
semana antes da menstruação e nos primeiros dias dela. O DSM-5 só fala em TDPM quando há prejuízo claro, e faltar
por causa da dor é um dos sinais que pedem investigar endometriose. Entra no resumo para a consulta.

## Qualidade do diário

`src/motor/cobertura.ts` diz quanto confiar no resultado: quantos dos últimos 90 dias foram anotados e quantas
semanas antes e depois da menstruação têm pelo menos 4 dias anotados, o mínimo que as comparações usam. Entra no
topo do resumo para a consulta e, quando falta dado, lembra de anotar a semana antes da menstruação mesmo sem sintoma.

## O que mais piora antes da menstruação

`src/motor/destaques.ts` compara a semana antes com a semana depois da menstruação, a mesma comparação que o diário
do DSM-5 usa para o TDPM, e mostra os 3 sintomas que mais pioram antes, com a média de 0 a 3 de cada semana. Entra
quem foi avaliado em pelo menos 2 ciclos, tem pelo menos sintoma leve antes e piora meio ponto ou mais. Na consulta
curta, é a primeira coisa a mostrar.

## Cólica que não passa com remédio

Quando a cólica fica moderada ou forte mesmo nos dias em que a pessoa anotou comprimido para dor, em 2 dias ou mais de
pelo menos 2 dos últimos 3 ciclos, o resumo avisa: dor menstrual que não melhora com analgésico comum é um dos sinais
para investigar endometriose (ESHRE, 2022). Entra também no texto da consulta (`src/motor/colica.ts`).

Ao salvar "Sobre você" pela primeira vez, o app confirma que guardou e leva direto ao diário do dia, em vez de só
fechar o formulário em silêncio.

## Lembrete de cópia

O diário fica só no aparelho, e isso tem um risco: limpar os dados do navegador, trocar de celular ou o Safari do
iPhone apagar os dados de um site que ficou 7 dias sem ser aberto (regra do WebKit para sites fora da tela de
início) leva meses de anotação junto. Depois de 14 dias anotados, o topo do diário avisa se a pessoa nunca baixou uma
cópia ou se a última tem 30 dias ou mais, com o botão "Baixar cópia agora" ali mesmo. No iPhone, o aviso ensina a pôr
o site na tela de início. Ao salvar um dia, o diário também pede ao navegador armazenamento persistente
(`navigator.storage.persist`), para não ser apagado quando faltar espaço.

## Há quanto tempo

"Desde quando?" é uma das primeiras perguntas da consulta, e a resposta costuma ser um chute. O resumo conta, para
cada sintoma, quantos ciclos seguidos ele chegou a moderado ou forte até o mais recente, e desde que mês. Só aparece
a partir de 3 ciclos seguidos, o que separa um mês ruim de um padrão; o ciclo em andamento não zera a conta antes de
o sintoma aparecer. A dor que "sempre foi assim" é um dos motivos de a endometriose levar anos para ser
diagnosticada. Entra na tela e no texto para a consulta.

## Sintoma novo

Quando um sintoma aparece moderado ou forte nos dois últimos ciclos e nunca tinha sido anotado antes (nem leve), o
resumo e o texto para a consulta o destacam, com a data em que surgiu. Dor na relação ou sangramento fora de hora que
aparecem do nada não são "a TPM de sempre". Precisa de pelo menos 2 ciclos anteriores para comparar.

O resumo para a consulta, que já tem mais de 10 partes, ganhou no topo um índice que leva direto a cada uma, sem
precisar rolar a tela toda no celular.

## Ao longo dos meses

Compara a semana antes da menstruação dos 3 últimos ciclos com a dos 3 anteriores, pela nota do sintoma mais forte
de cada dia (0 a 3). Diferença de meio ponto ou mais vira "piorando" ou "melhorando", no resumo e no texto para a
consulta. Quem sente que "está pior este ano" passa a ter como mostrar. Precisa de 6 ciclos com pelo menos 4 dias
anotados na semana antes.

Ao salvar o dia, o diário confirma a data ("Dia 29/12 salvo.") e, a partir de 3 dias, mostra a sequência de dias
anotados. Salvar na data errada era fácil de não perceber.

## Avisar quem mora com você

Quando o diário já mostra o que piora antes da menstruação e há previsão da próxima, o aviso da previsão ganha um
recado pronto: as datas da semana antes, o que costuma piorar nela (tirado do próprio diário) e o que ajuda. Conversar
antes, num dia bom, costuma funcionar melhor do que explicar no meio da crise. O botão abre o WhatsApp com o texto, e
a pessoa escolhe se manda e para quem.

O campo de descrever com suas palavras (quando a IA está ligada) ganhou rótulo visível: antes, só o texto de exemplo
dizia o que escrever, e ele some ao digitar.

## Em 30 segundos

O resumo começa com até 3 frases para falar logo no começo da consulta, que no SUS costuma ser curta: o sinal de
alarme, se houver; o que vale conversar; e o sintoma que mais piora antes da menstruação ou quanto os sintomas
atrapalham. Só junta o que o resumo completo já diz (`src/motor/trinta.ts`).

No diário, um botão logo depois da menstruação salva o dia sem sintomas com um toque. Dia sem sintoma é o dado que
mais falta: é com ele que a semana antes da menstruação é comparada.

## O ciclo médio

O resumo mostra uma tabela com os sintomas que mais pioram, dia a dia, de 7 dias antes a 7 dias depois do 1º dia da
menstruação, com a média de todos os ciclos anotados. É a média por evento da eletrofisiologia: alinhar os ciclos
pelo mesmo ponto faz o padrão aparecer, mesmo quando um ciclo tem 26 dias e o outro 32. Um dia só ganha média com
registro em pelo menos 2 ciclos (`src/motor/ciclomedio.ts`).

## Dor de cabeça e menstruação

`src/motor/cefaleia.ts` procura dor de cabeça moderada ou forte na janela que a Classificação Internacional das
Cefaleias (ICHD-3, apêndice A1.1) usa para enxaqueca menstrual: do 2º dia antes ao 3º dia da menstruação, em pelo
menos 2 de 3 ciclos. Se a dor só aparece ali, o resumo mostra o padrão da enxaqueca menstrual; se aparece também
em outros dias, o da enxaqueca relacionada à menstruação. Precisa de 3 ciclos com a janela toda anotada. A frase
lembra que dor com aura e pílula com estrogênio é assunto para contar ao médico logo. Essa dor costuma ser chamada
de "TPM", e tem tratamento próprio.

## Perguntas para a consulta

O resumo sugere perguntas a partir das hipóteses ("Essa cólica pode ser endometriose? Vale fazer ultrassom com preparo
intestinal?"), tiradas dos próximos passos de cada quadro do catálogo, e guarda as perguntas que a própria pessoa
escrever, uma por linha. Todas entram no texto para a consulta, com as dela primeiro. A consulta é curta e a pessoa
costuma sair lembrando do que esqueceu de perguntar (`src/motor/perguntas.ts`).

## Remédio para dor por ciclo

No diário, um campo opcional anota quantos comprimidos para dor a pessoa tomou no dia. O resumo mostra em quantos
ciclos precisou, quantos dias e quantos comprimidos em média, e avisa quando foi preciso remédio por 3 dias ou mais
em todos os ciclos completos (com pelo menos 2 ciclos). Cólica que pede remédio vários dias, ou que não passa com ele,
está entre os sinais que a diretriz de endometriose da ESHRE (2022) manda investigar, e "você toma o quê, e quanto?"
é pergunta certa da consulta. O número também vai para a planilha e para o texto da consulta.

## Antes e depois do tratamento

No resumo, a pessoa diz quando começou um remédio, pílula, DIU, terapia ou outra mudança. O app compara a média
de cada sintoma (0 a 3) nos dias anotados antes, até 90, com os dias depois, e marca o que melhorou, piorou ou ficou
parecido (diferença de meio ponto). Pede pelo menos 7 dias de cada lado, e a comparação também vai no texto para a
consulta. Responde à pergunta que o médico sempre faz no retorno, "e aí, melhorou?", com o que foi anotado e não com
a memória. Não manda parar nem trocar remédio (`src/motor/tratamento.ts`).

## Onde entra a IA (`src/ia/`, opcional)

"Descrever com suas palavras": a pessoa escreve "cólica que desce pra perna e dói pra evacuar" e o Claude
(`claude-opus-5-5`) sugere os itens do diário.

- A resposta é forçada por **JSON Schema** e os sintomas possíveis são um `enum` com os ids do catálogo:
  a IA não consegue inventar sintoma nem doença.
- Cada sugestão traz o **trecho exato** do relato; o código descarta a sugestão se o trecho não estiver no texto.
- A pessoa **confirma** cada item antes de ir para o diário.
- Se o relato descrever um sinal de alarme, ele é mostrado na hora.
- Recusa do modelo: `fallbacks: "default"` tenta outro modelo no servidor; se ainda vier `refusal`, a tela pede
  para marcar à mão.
- **A IA nunca gera hipótese.** Quem decide é o motor de regras.

O app funciona inteiro sem a IA. Para ligar:

```bash
ant auth login            # ou defina ANTHROPIC_API_KEY
npm run ia                # servidor em http://localhost:8787
VITE_IA_URL=http://localhost:8787 npm run dev
```

## Rodar

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 31 testes
npm run typecheck
npm run build      # site estático em dist/
npm run exportar   # atualiza catalogo/anotacoes.tsv
```

## Testes

- **Casos simulados** (`tests/avaliar.test.ts`), escritos a partir das diretrizes: TDPM, depressão que piora antes
  da menstruação (não pode virar TDPM), endometriose, SOP em adulta e em adolescente, primeiro ano depois da
  menarca, perimenopausa aos 47 contra insuficiência ovariana aos 35 com o mesmo diário, sangramento intenso
  com cansaço, tireoide, diário sem nada, alarmes, gestação, método hormonal.
- **Catálogo:** ids únicos, todo código HPO existe na versão oficial registrada, todo quadro tem sinal principal,
  próximos passos e fonte, e o `.tsv` aberto está em dia.
- **IA** com cliente falso: formato do pedido, `enum` do catálogo, id inventado e trecho falso descartados,
  recusa, erro de rede, texto vazio ou longo.

## Privacidade e ética

- Dados de saúde são **dados sensíveis pela LGPD**. O diário não sai do aparelho.
- **Exportação em FHIR R4** (`src/motor/fhir.ts`): o diário sai como Bundle de Observations, com sintomas
  codificados em HPO, intensidade em SNOMED CT, fluxo menstrual em LOINC (49033-4) e pontos PBAC. Não leva
  Patient nem nome: a pessoa escolhe para quem entregar. É exportação simples, ainda sem os perfis da RNDS.
- **Senha do diário (opcional)**, para quem divide o celular: com ela ligada, diário e perfil ficam
  cifrados no aparelho (PBKDF2-SHA256 com 250 mil iterações + AES-GCM 256, pela Web Crypto do navegador,
  IV novo a cada gravação) e nada legível sobra no `localStorage`. O atlas e os sinais de alerta seguem
  abertos. A senha não é guardada em lugar nenhum: esqueceu, só dá para apagar e restaurar uma cópia.
  Um PIN curto não resiste a ataque de força bruta com o aparelho em mãos e tempo; a proteção é contra
  o olhar de quem pega o celular emprestado (`src/web/cofre.ts`).
- O texto livre só vai para a IA se a função estiver ligada e a pessoa usar, sem nome, e não é guardado.
- Validar com pacientes reais exige aprovação de **Comitê de Ética em Pesquisa (CEP)**. Esta versão foi
  validada só com casos simulados. O próximo passo é a revisão clínica do catálogo por uma ginecologista
  e por docentes do curso.

## Próximos passos

- Incluir SNOMED CT e checar os códigos automaticamente pela API da OMS a cada versão.
- Questionários dentro do app quando a licença permitir (PHQ-9, GAD-7).
- Atlas em Libras e espanhol; material para impressão (cartaz de UBS, roteiro de aula).
- Propor as anotações ao projeto HPO.

## Licenças

Código: MIT. Catálogo (`catalogo/`) e textos do atlas: CC BY 4.0.
