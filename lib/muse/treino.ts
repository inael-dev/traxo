import { and, count, desc, eq, gte, inArray, isNull, lt, max } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  exercises as exercisesTable,
  sessionSets,
  userExerciseWeights,
  workoutSessions,
} from "@/lib/db/schema";
import { exercises, getExercisesByWorkout } from "@/lib/data/exercises";
import { ALL_WORKOUTS, WEEKLY_SCHEDULE, WORKOUT_META } from "@/lib/data/types";
import type { Exercise, WorkoutType } from "@/lib/data/types";
import { ehUuid, ErroEntrada } from "./auth";
import { agoraFortaleza, limitesDoDia } from "./tempo";

// ─── Lógica pura ──────────────────────────────────────────────────────────────

/** Treino do dia da semana (Fortaleza), ou o pedido em ?dia=1..5. null = descanso. */
export function tipoDoTreino(diaSemana: number, dia?: string | null): WorkoutType | null {
  if (dia != null) {
    if (!(ALL_WORKOUTS as string[]).includes(dia)) throw new ErroEntrada("Dia inválido. Use de 1 a 5.");
    return dia as WorkoutType;
  }
  return WEEKLY_SCHEDULE[diaSemana] ?? null;
}

export function ehPorTempo(ex: Exercise): boolean {
  return ex.repsScheme[0]?.unit === "s";
}

/** "6–10", ou "30–60 s" nos exercícios por tempo. */
export function textoReps(ex: Exercise): string {
  const r = ex.repsScheme[0];
  const faixa = r.repsMax ? `${r.reps}–${r.repsMax}` : String(r.reps);
  return r.unit === "s" ? `${faixa} s` : faixa;
}

export type SerieLancada = { carga: number; reps: number };

const soChaves = (obj: Record<string, unknown>, permitidas: string[]) =>
  Object.keys(obj).every((k) => permitidas.includes(k));

export function validarLancamento(corpo: Record<string, unknown>): {
  exercicio: Exercise;
  series: SerieLancada[];
} {
  if (!soChaves(corpo, ["exercicio_id", "series"])) throw new ErroEntrada("Campo não permitido.");
  const exercicio = exercises.find((e) => e.id === corpo.exercicio_id);
  if (!exercicio) throw new ErroEntrada("Exercício não encontrado.");

  const lista = corpo.series;
  if (!Array.isArray(lista) || lista.length < 1 || lista.length > 10) {
    throw new ErroEntrada("Envie de 1 a 10 séries.");
  }
  const repsMax = ehPorTempo(exercicio) ? 600 : 100;
  const series = lista.map((item): SerieLancada => {
    if (!item || typeof item !== "object" || Array.isArray(item)) throw new ErroEntrada("Série inválida.");
    const s = item as Record<string, unknown>;
    if (!soChaves(s, ["carga", "reps"])) throw new ErroEntrada("Campo não permitido.");
    const { carga, reps } = s;
    if (typeof carga !== "number" || !Number.isFinite(carga) || carga < 0 || carga > 500) {
      throw new ErroEntrada("Carga inválida. Use de 0 a 500 kg.");
    }
    if (typeof reps !== "number" || !Number.isInteger(reps) || reps < 1 || reps > repsMax) {
      throw new ErroEntrada(
        ehPorTempo(exercicio)
          ? "Tempo inválido. Use de 1 a 600 segundos."
          : "Repetições inválidas. Use de 1 a 100."
      );
    }
    return { carga: Math.round(carga * 100) / 100, reps };
  });
  return { exercicio, series };
}

const numero = (n: number) => String(n).replace(".", ",");

/** "Supino reto com barra: 4 séries lançadas (40 kg × 8, 8, 7, 6)." */
export function resumoLancamento(ex: Exercise, series: SerieLancada[]): string {
  const sufixo = ehPorTempo(ex) ? " s" : "";
  // junta séries seguidas com a mesma carga
  const grupos: { carga: number; reps: number[] }[] = [];
  for (const s of series) {
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.carga === s.carga) ultimo.reps.push(s.reps);
    else grupos.push({ carga: s.carga, reps: [s.reps] });
  }
  const detalhe = grupos
    .map((g) => {
      const reps = g.reps.map((r) => `${r}${sufixo}`).join(", ");
      return ehPorTempo(ex) && g.carga === 0 ? reps : `${numero(g.carga)} kg × ${reps}`;
    })
    .join("; ");
  const n = series.length;
  return `${ex.name}: ${n} ${n === 1 ? "série lançada" : "séries lançadas"} (${detalhe}).`;
}

export function validarDesfazer(corpo: Record<string, unknown>): string[] {
  if (!soChaves(corpo, ["series_ids"])) throw new ErroEntrada("Campo não permitido.");
  const ids = corpo.series_ids;
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 10 || !ids.every(ehUuid)) {
    throw new ErroEntrada("Envie de 1 a 10 ids de séries.");
  }
  return [...new Set(ids.map((id) => id.toLowerCase()))];
}

// ─── Banco ────────────────────────────────────────────────────────────────────

/** Sessões do usuário iniciadas no dia (Fortaleza). */
const sessoesDoDia = (userId: string, data: string) => {
  const { inicio, fim } = limitesDoDia(data);
  return and(
    eq(workoutSessions.userId, userId),
    gte(workoutSessions.startedAt, inicio),
    lt(workoutSessions.startedAt, fim)
  );
};

export async function treinoHoje(userId: string, dia?: string | null, agora = new Date()) {
  const { data, diaSemana } = agoraFortaleza(agora);
  const tipo = tipoDoTreino(diaSemana, dia);
  if (!tipo) return { data, descanso: true, treino: null, exercicios: [] };

  const lista = getExercisesByWorkout(tipo);
  const ids = lista.map((e) => e.id);

  const [cargas, feitas] = await Promise.all([
    db
      .select({ exerciseId: userExerciseWeights.exerciseId, weight: userExerciseWeights.weight })
      .from(userExerciseWeights)
      .where(
        and(
          eq(userExerciseWeights.userId, userId),
          eq(userExerciseWeights.partIndex, 0),
          inArray(userExerciseWeights.exerciseId, ids)
        )
      ),
    db
      .select({ exerciseId: sessionSets.exerciseId, total: count(sessionSets.id) })
      .from(sessionSets)
      .innerJoin(workoutSessions, eq(workoutSessions.id, sessionSets.sessionId))
      .where(and(sessoesDoDia(userId, data), inArray(sessionSets.exerciseId, ids)))
      .groupBy(sessionSets.exerciseId),
  ]);
  const cargaDe = new Map(cargas.map((c) => [c.exerciseId, Number(c.weight)]));
  const feitasDe = new Map(feitas.map((f) => [f.exerciseId, Number(f.total)]));

  return {
    data,
    descanso: false,
    treino: { tipo, titulo: WORKOUT_META[tipo].title },
    exercicios: lista.map((e) => ({
      id: e.id,
      nome: e.name,
      grupo: e.muscleGroup,
      series: e.sets,
      reps: textoReps(e),
      descanso_s: e.restSeconds,
      nota: e.repsScheme[0]?.note ?? null,
      ultima_carga: cargaDe.get(e.id) ?? null,
      unidade: e.weightUnit ?? "placa",
      series_feitas_hoje: feitasDe.get(e.id) ?? 0,
    })),
  };
}

export async function lancarSeries(userId: string, corpo: Record<string, unknown>, agora = new Date()) {
  const { exercicio, series } = validarLancamento(corpo);
  const { data } = agoraFortaleza(agora);

  // session_sets e user_exercise_weights têm FK para a biblioteca de exercícios do banco.
  const [naBiblioteca] = await db
    .select({ id: exercisesTable.id })
    .from(exercisesTable)
    .where(eq(exercisesTable.id, exercicio.id));
  if (!naBiblioteca) {
    throw new ErroEntrada("Exercício ainda não está no banco. Rode a sincronização de exercícios.");
  }

  // sessão de hoje, do mesmo treino, ainda aberta; senão cria
  let [sessao] = await db
    .select({ id: workoutSessions.id })
    .from(workoutSessions)
    .where(
      and(
        sessoesDoDia(userId, data),
        eq(workoutSessions.workoutType, exercicio.workoutType),
        isNull(workoutSessions.completedAt)
      )
    )
    .orderBy(desc(workoutSessions.startedAt))
    .limit(1);
  if (!sessao) {
    [sessao] = await db
      .insert(workoutSessions)
      .values({ userId, workoutType: exercicio.workoutType, startedAt: agora })
      .returning({ id: workoutSessions.id });
  }

  const [{ maior }] = await db
    .select({ maior: max(sessionSets.setIndex) })
    .from(sessionSets)
    .where(and(eq(sessionSets.sessionId, sessao.id), eq(sessionSets.exerciseId, exercicio.id)));
  const primeiro = maior == null ? 0 : maior + 1;

  const ultimaCarga = String(series[series.length - 1].carga);
  // batch = uma transação só: as séries e a carga entram juntas
  const [inseridas] = await db.batch([
    db
      .insert(sessionSets)
      .values(
        series.map((s, i) => ({
          sessionId: sessao.id,
          exerciseId: exercicio.id,
          setIndex: primeiro + i,
          weight: String(s.carga),
          repsCompleted: s.reps,
        }))
      )
      .returning({ id: sessionSets.id, setIndex: sessionSets.setIndex }),
    db
      .insert(userExerciseWeights)
      .values({ userId, exerciseId: exercicio.id, partIndex: 0, weight: ultimaCarga })
      .onConflictDoUpdate({
        target: [
          userExerciseWeights.userId,
          userExerciseWeights.exerciseId,
          userExerciseWeights.partIndex,
        ],
        set: { weight: ultimaCarga, updatedAt: new Date() },
      }),
  ]);

  return {
    ok: true,
    sessao_id: sessao.id,
    series_ids: [...inseridas].sort((a, b) => a.setIndex - b.setIndex).map((s) => s.id),
    resumo: resumoLancamento(exercicio, series),
  };
}

export async function desfazerSeries(userId: string, corpo: Record<string, unknown>) {
  const ids = validarDesfazer(corpo);
  // só séries de sessões do próprio usuário
  const apagadas = await db
    .delete(sessionSets)
    .where(
      and(
        inArray(sessionSets.id, ids),
        inArray(
          sessionSets.sessionId,
          db.select({ id: workoutSessions.id }).from(workoutSessions).where(eq(workoutSessions.userId, userId))
        )
      )
    )
    .returning({ id: sessionSets.id });
  return { ok: true, apagadas: apagadas.length };
}

/** Andamento do treino do dia, para o resumo. null em dia de descanso. */
export async function andamentoDoTreino(userId: string, agora = new Date()) {
  const { data, diaSemana } = agoraFortaleza(agora);
  const tipo = tipoDoTreino(diaSemana);
  if (!tipo) return null;

  const sessoes = await db
    .select({ completedAt: workoutSessions.completedAt, series: count(sessionSets.id) })
    .from(workoutSessions)
    .leftJoin(sessionSets, eq(sessionSets.sessionId, workoutSessions.id))
    .where(and(sessoesDoDia(userId, data), eq(workoutSessions.workoutType, tipo)))
    .groupBy(workoutSessions.id);

  const planejadas = getExercisesByWorkout(tipo).reduce((soma, e) => soma + e.sets, 0);
  const feitas = sessoes.reduce((soma, s) => soma + Number(s.series), 0);
  return {
    tipo,
    titulo: WORKOUT_META[tipo].title,
    series_planejadas: planejadas,
    series_feitas: feitas,
    concluido: feitas >= planejadas || sessoes.some((s) => s.completedAt != null),
  };
}
