import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { sessionSets, userExerciseWeights, workoutSessions } from "@/lib/db/schema";
import type { SyncOp } from "@/lib/sync";

const USER_ID = process.env.INAEL_USER_ID!;

async function apply(op: SyncOp) {
  switch (op.t) {
    case "session":
      await db
        .insert(workoutSessions)
        .values({
          id: op.id,
          userId: USER_ID,
          workoutType: op.workoutType,
          startedAt: new Date(op.startedAt),
        })
        .onConflictDoNothing();
      return;

    case "set":
    case "unset": {
      // remove duplicata; no "set", insere de novo
      await db
        .delete(sessionSets)
        .where(
          and(
            eq(sessionSets.sessionId, op.sessionId),
            eq(sessionSets.exerciseId, op.exerciseId),
            eq(sessionSets.setIndex, op.setIndex)
          )
        );
      if (op.t === "set") {
        await db.insert(sessionSets).values({
          sessionId: op.sessionId,
          exerciseId: op.exerciseId,
          setIndex: op.setIndex,
          weight: String(op.weight),
          repsCompleted: op.reps,
        });
      }
      return;
    }

    case "complete": {
      const [session] = await db
        .select({ startedAt: workoutSessions.startedAt })
        .from(workoutSessions)
        .where(and(eq(workoutSessions.id, op.sessionId), eq(workoutSessions.userId, USER_ID)));
      if (!session) return;
      const completedAt = new Date(op.completedAt);
      const duration = Math.max(0, Math.round((completedAt.getTime() - session.startedAt.getTime()) / 1000));
      await db
        .update(workoutSessions)
        .set({ completedAt, durationSeconds: duration })
        .where(eq(workoutSessions.id, op.sessionId));
      return;
    }

    case "weight":
      await db
        .insert(userExerciseWeights)
        .values({
          userId: USER_ID,
          exerciseId: op.exerciseId,
          partIndex: op.partIndex,
          weight: String(op.weight),
        })
        .onConflictDoUpdate({
          target: [
            userExerciseWeights.userId,
            userExerciseWeights.exerciseId,
            userExerciseWeights.partIndex,
          ],
          set: { weight: String(op.weight), updatedAt: new Date() },
        });
      return;
  }
}

export async function POST(request: Request) {
  let ops: SyncOp[];
  try {
    const body = await request.json();
    if (!Array.isArray(body?.ops) || body.ops.length > 500) throw new Error("ops inválido");
    ops = body.ops;
  } catch {
    return Response.json({ error: "corpo inválido" }, { status: 400 });
  }

  // Em ordem: a sessão precisa existir antes das séries.
  // `done` = quantas operações do começo do lote o cliente pode tirar da fila.
  let done = 0;
  let skipped = 0;
  for (const op of ops) {
    try {
      await apply(op);
    } catch (err) {
      if (!isPermanent(err)) {
        // banco fora do ar ou rede: para aqui e o cliente tenta o resto depois
        console.error("sync: falha temporária", err);
        return Response.json({ done, skipped }, { status: 503 });
      }
      // dado que nunca vai entrar (ex.: exercício que não existe mais): pula
      skipped++;
      console.error("sync: operação descartada", op, err);
    }
    done++;
  }
  return Response.json({ done, skipped });
}

// Violação de integridade (classe 23) ou dado malformado (classe 22) do Postgres.
function isPermanent(err: unknown): boolean {
  for (let e = err as { code?: unknown; cause?: unknown } | undefined; e; e = e.cause as typeof e) {
    if (typeof e.code === "string" && /^(22|23)/.test(e.code)) return true;
  }
  return false;
}
