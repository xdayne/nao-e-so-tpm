/**
 * Lembrete diário para preencher o diário, como evento repetido na agenda do celular (.ics).
 * Sem servidor e sem notificação do app: quem lembra é a agenda da própria pessoa.
 * O título é neutro de propósito: aparece na tela bloqueada e não deve expor nada de saúde.
 */
export function lembreteDiarioIcs(hora: string, hoje: string, url = ""): string {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)) throw new Error("Hora inválida (use HH:MM).");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(hoje)) throw new Error("Data inválida.");
  const dia = hoje.replace(/-/g, "");
  const [h, m] = hora.split(":");
  const inicio = `${dia}T${h}${m}00`; // horário local do aparelho (sem fuso), todo dia
  const fimMin = (Number(h) * 60 + Number(m) + 5) % (24 * 60);
  const fim = `${dia}T${String(Math.floor(fimMin / 60)).padStart(2, "0")}${String(fimMin % 60).padStart(2, "0")}00`;
  const carimbo = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Nao e so TPM//PT-BR",
    "BEGIN:VEVENT",
    `UID:diario-${dia}-${h}${m}@nao-e-so-tpm`,
    `DTSTAMP:${carimbo}`,
    `DTSTART:${inicio}`,
    `DTEND:${fimMin > Number(h) * 60 + Number(m) ? fim : inicio}`,
    "RRULE:FREQ=DAILY",
    "SUMMARY:Diário (1 minuto)",
    `DESCRIPTION:Anotar como foi o dia.${url ? `\\n${url}` : ""}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:PT0M",
    "DESCRIPTION:Diário (1 minuto)",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n") + "\r\n";
}

/**
 * Previsão do próximo ciclo na agenda: um evento de dia inteiro para a semana antes (a que mais
 * importa anotar) e outro para a faixa provável da menstruação. Títulos neutros, sem palavra de saúde.
 */
export function previsaoIcs(p: { cedo: string; tarde: string; semanaAntes: [string, string] }, url = ""): string {
  const d = (s: string) => s.replace(/-/g, "");
  const depois = (s: string) => new Date(Date.parse(s) + 86_400_000).toISOString().slice(0, 10).replace(/-/g, "");
  const carimbo = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const evento = (uid: string, inicio: string, fimInclusivo: string, titulo: string, descricao: string, alarme: boolean) => [
    "BEGIN:VEVENT",
    `UID:${uid}-${d(inicio)}@nao-e-so-tpm`,
    `DTSTAMP:${carimbo}`,
    `DTSTART;VALUE=DATE:${d(inicio)}`,
    `DTEND;VALUE=DATE:${depois(fimInclusivo)}`, // DTEND de dia inteiro é exclusivo
    `SUMMARY:${titulo}`,
    `DESCRIPTION:${descricao}${url ? `\\n${url}` : ""}`,
    "TRANSP:TRANSPARENT",
    ...(alarme ? ["BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT9H", `DESCRIPTION:${titulo}`, "END:VALARM"] : []),
    "END:VEVENT",
  ];
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Nao e so TPM//PT-BR",
    ...evento("semana", p.semanaAntes[0], p.semanaAntes[1], "Semana de anotar", "Anote todos os dias desta semana.", true),
    ...evento("ciclo", p.cedo, p.tarde, "Ciclo", "Faixa prevista. Não serve para evitar gravidez.", false),
    "END:VCALENDAR",
  ].join("\r\n") + "\r\n";
}
