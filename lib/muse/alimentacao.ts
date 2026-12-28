import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { refeicoesFeitas } from "@/lib/db/schema";
import {
  CARDAPIO,
  EQUIVALENTES,
  LEMBRETES_DO_DIA,
  ORIENTACOES_POR_REFEICAO,
  REFEICOES,
  ehGrupoId,
  ehRefeicaoId,
  getRefeicao,
} from "@/lib/data/alimentacao";
import type { Refeicao, RefeicaoId } from "@/lib/data/alimentacao";
import { ErroEntrada } from "./auth";
import { agoraFortaleza, dataValida, paraMinutos, somarDias } from "./tempo";
import { andamentoDoTreino } from "./treino";

// ─── Lógica pura ──────────────────────────────────────────────────────────────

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

export function lerRefeicaoId(v: unknown): RefeicaoId {
  if (!ehRefeicaoId(v)) throw new ErroEntrada("Refeição inválida. Use cafe, almoco, lanche, jantar ou ceia.");
  return v;
}

/** Refeições obrigatórias que ainda não foram marcadas (a ceia é opcional). */
export function refeicoesQueFaltam(feitas: RefeicaoId[]): RefeicaoId[] {
  return REFEICOES.filter((r) => !r.opcional && !feitas.includes(r.id)).map((r) => r.id);
}

export function equivalentes(grupo: string | null) {
  if (!ehGrupoId(grupo)) {
    throw new ErroEntrada("Grupo inválido. Use carboidrato, proteina, gordura, fruta, verdura ou legume.");
  }
  const { nome, itens } = EQUIVALENTES[grupo];
  // verduras e legumes são sugestões: não têm quantidade por porção
  const temQuantidade = itens.some((i) => i.quantidade != null);
  return { grupo, nome, porcao_de: temQuantidade ? "1 porção" : null, itens };
}

export type Marcacao = { refeicao: RefeicaoId; opcao: 1 | 2 | null; observacao: string | null; data: string };

export function validarMarcacao(corpo: Record<string, unknown>, hoje: string): Marcacao {
  const permitidos = ["refeicao", "opcao", "observacao", "data"];
  if (!Object.keys(corpo).every((k) => permitidos.includes(k))) throw new ErroEntrada("Campo não permitido.");

  const refeicao = lerRefeicaoId(corpo.refeicao);

  const opcao = corpo.opcao ?? null;
  if (opcao !== null && opcao !== 1 && opcao !== 2) throw new ErroEntrada("Opção inválida. Use 1 ou 2.");

  let observacao: string | null = null;
  if (corpo.observacao != null) {
    if (typeof corpo.observacao !== "string" || corpo.observacao.length > 300) {
      throw new ErroEntrada("Observação inválida. Use até 300 caracteres.");
    }
    observacao = corpo.observacao.trim() || null;
  }

  let data = hoje;
  if (corpo.data != null) {
    if (!dataValida(corpo.data) || (corpo.data !== hoje && corpo.data !== somarDias(hoje, -1))) {
      throw new ErroEntrada("Data inválida. Só hoje ou ontem.");
    }
    data = corpo.data;
  }
  return { refeicao, opcao, observacao, data };
}

/** "Almoço marcado. Faltam hoje: lanche, jantar." */
export function resumoMarcacao(m: Marcacao, feitas: RefeicaoId[], hoje: string): string {
  const nome = getRefeicao(m.refeicao).nome.replace(" (opcional)", "");
  const ontem = m.data !== hoje;
  const faltam = refeicoesQueFaltam(feitas).map((id) => getRefeicao(id).curto);
  const quando = ontem ? "ontem" : "hoje";
  const resto = faltam.length
    ? `${ontem ? "Faltaram ontem" : "Faltam hoje"}: ${faltam.join(", ")}.`
    : `Todas as refeições de ${quando} estão marcadas.`;
  const marcado = m.refeicao === "ceia" ? "marcada" : "marcado";
  return `${nome}${ontem ? " de ontem" : ""} ${marcado}. ${resto}`;
}

// ─── Banco ────────────────────────────────────────────────────────────────────

export async function refeicoesFeitasEm(userId: string, data: string): Promise<RefeicaoId[]> {
  const linhas = await db
    .select({ refeicao: refeicoesFeitas.refeicao })
    .from(refeicoesFeitas)
    .where(and(eq(refeicoesFeitas.userId, userId), eq(refeicoesFeitas.data, data)));
  const feitas = linhas.map((l) => l.refeicao);
  // na ordem do dia
  return REFEICOES.map((r) => r.id).filter((id) => feitas.includes(id));
}

export async function alimentacaoAgora(userId: string, pedida: string | null, agora = new Date()) {
  const { data, minutos } = agoraFortaleza(agora);
  const { refeicao, amanha } =
    pedida != null ? { refeicao: getRefeicao(lerRefeicaoId(pedida)), amanha: false } : refeicaoDaHora(minutos);

  // O cardápio não depende do banco. Se a consulta da marcação falhar,
  // ja_feita vai null em vez de derrubar a resposta.
  let jaFeita: boolean | null = false;
  if (!amanha) {
    try {
      jaFeita = (await refeicoesFeitasEm(userId, data)).includes(refeicao.id);
    } catch (err) {
      console.error("muse alimentacao/agora: marcação indisponível", err instanceof Error ? err.message : "");
      jaFeita = null;
    }
  }

  return {
    refeicao: {
      id: refeicao.id,
      nome: refeicao.nome,
      janela: `${refeicao.janela.inicio}–${refeicao.janela.fim}`,
      porcoes: refeicao.porcoes,
    },
    amanha,
    opcoes: CARDAPIO[refeicao.id],
    ja_feita: jaFeita,
    orientacoes: ORIENTACOES_POR_REFEICAO[refeicao.id],
  };
}

export async function marcarRefeicao(userId: string, corpo: Record<string, unknown>, agora = new Date()) {
  const { data: hoje } = agoraFortaleza(agora);
  const m = validarMarcacao(corpo, hoje);

  await db
    .insert(refeicoesFeitas)
    .values({ userId, data: m.data, refeicao: m.refeicao, opcao: m.opcao, observacao: m.observacao })
    .onConflictDoUpdate({
      target: [refeicoesFeitas.userId, refeicoesFeitas.data, refeicoesFeitas.refeicao],
      set: { opcao: m.opcao, observacao: m.observacao, criadoEm: new Date() },
    });

  const feitas = await refeicoesFeitasEm(userId, m.data);
  return { ok: true, resumo: resumoMarcacao(m, feitas, hoje) };
}

export async function desmarcarRefeicao(
  userId: string,
  refeicaoParam: string | null,
  dataParam: string | null,
  agora = new Date()
) {
  const refeicao = lerRefeicaoId(refeicaoParam);
  const data = dataParam ?? agoraFortaleza(agora).data;
  if (!dataValida(data)) throw new ErroEntrada("Data inválida. Use AAAA-MM-DD.");

  await db
    .delete(refeicoesFeitas)
    .where(
      and(eq(refeicoesFeitas.userId, userId), eq(refeicoesFeitas.data, data), eq(refeicoesFeitas.refeicao, refeicao))
    );
  return { ok: true };
}

export async function resumoHoje(userId: string, agora = new Date()) {
  const { data } = agoraFortaleza(agora);
  const [treino, feitas] = await Promise.all([andamentoDoTreino(userId, agora), refeicoesFeitasEm(userId, data)]);

  const proteina = (ids: RefeicaoId[]) =>
    ids.reduce((soma, id) => soma + (getRefeicao(id).porcoes?.proteina ?? 0), 0);

  return {
    data,
    treino,
    refeicoes: {
      feitas,
      faltam: refeicoesQueFaltam(feitas),
      ceia_opcional: !feitas.includes("ceia"),
    },
    porcoes_proteina: { feitas: proteina(feitas), total: proteina(REFEICOES.map((r) => r.id)) },
    lembretes: LEMBRETES_DO_DIA,
  };
}
