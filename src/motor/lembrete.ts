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
