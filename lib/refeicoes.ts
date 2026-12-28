// Regras das refeições que valem no servidor e no app (sem banco).
import { REFEICOES, getRefeicao } from "@/lib/data/alimentacao";
import type { Refeicao, RefeicaoId } from "@/lib/data/alimentacao";
import { paraMinutos } from "@/lib/muse/tempo";

/**
 * Refeição da hora: a que tem a janela aberta; fora de janela, a próxima do dia;
 * depois da última janela (22:30), o café da manhã de amanhã.
 */
export function refeicaoDaHora(minutos: number): { refeicao: Refeicao; amanha: boolean } {
  const atual = REFEICOES.find(
    (r) => minutos >= paraMinutos(r.janela.inicio) && minutos <= paraMinutos(r.janela.fim)
  );
  if (atual) return { refeicao: atual, amanha: false };
  const proxima = REFEICOES.find((r) => paraMinutos(r.janela.inicio) > minutos);
  if (proxima) return { refeicao: proxima, amanha: false };
  return { refeicao: REFEICOES[0], amanha: true };
}

/** Refeições obrigatórias que ainda não foram marcadas (a ceia é opcional). */
export function refeicoesQueFaltam(feitas: RefeicaoId[]): RefeicaoId[] {
  return REFEICOES.filter((r) => !r.opcional && !feitas.includes(r.id)).map((r) => r.id);
}

/** Soma das porções de proteína das refeições dadas. */
export function porcoesDeProteina(ids: RefeicaoId[]): number {
  return ids.reduce((soma, id) => soma + (getRefeicao(id).porcoes?.proteina ?? 0), 0);
}

/** 0.5 → "½", 1.5 → "1½" */
export function textoPorcao(n: number): string {
  const inteiro = Math.floor(n);
  return n === inteiro ? String(n) : `${inteiro || ""}½`;
}
