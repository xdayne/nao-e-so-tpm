import { expect, it } from "vitest";
import { lembreteDiarioIcs } from "../src/motor/lembrete.ts";

it("evento diário no horário local, com alarme e título neutro", () => {
  const ics = lembreteDiarioIcs("21:00", "2026-12-15", "https://exemplo.org/#/diario");
  expect(ics).toContain("DTSTART:20261215T210000\r\n");
  expect(ics).toContain("DTEND:20261215T210500\r\n");
  expect(ics).toContain("RRULE:FREQ=DAILY");
  expect(ics).toContain("TRIGGER:PT0M");
  expect(ics).toContain("SUMMARY:Diário (1 minuto)");
  expect(ics).not.toMatch(/SUMMARY:.*(TPM|menstrua)/i);
  expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
});

it("perto da meia-noite não cria fim antes do início; hora inválida dá erro", () => {
  expect(lembreteDiarioIcs("23:58", "2026-12-15")).toContain("DTEND:20261215T235800");
  expect(() => lembreteDiarioIcs("25:00", "2026-12-15")).toThrow();
});
