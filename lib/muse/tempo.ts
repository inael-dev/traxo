// Datas e horários da integração: sempre Fortaleza (UTC−3, sem horário de verão).
// Nada aqui depende do fuso do servidor (na Vercel é UTC).

const OFFSET_MS = 3 * 60 * 60 * 1000;
const DIA_MS = 24 * 60 * 60 * 1000;

export type AgoraFortaleza = { data: string; minutos: number; diaSemana: number };

export function agoraFortaleza(agora: Date = new Date()): AgoraFortaleza {
  const local = new Date(agora.getTime() - OFFSET_MS);
  return {
    data: local.toISOString().slice(0, 10),
    minutos: local.getUTCHours() * 60 + local.getUTCMinutes(),
    diaSemana: local.getUTCDay(),
  };
}

/** "AAAA-MM-DD" que existe de verdade no calendário. */
export function dataValida(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** Soma dias a uma data "AAAA-MM-DD". */
export function somarDias(data: string, dias: number): string {
  return new Date(Date.parse(`${data}T00:00:00Z`) + dias * DIA_MS).toISOString().slice(0, 10);
}

/** Instantes (UTC) em que o dia de Fortaleza começa e termina: [inicio, fim). */
export function limitesDoDia(data: string): { inicio: Date; fim: Date } {
  const inicio = new Date(Date.parse(`${data}T00:00:00Z`) + OFFSET_MS);
  return { inicio, fim: new Date(inicio.getTime() + DIA_MS) };
}

/** "07:30" → 450 */
export function paraMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}
