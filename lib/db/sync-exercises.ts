// Sincroniza só a biblioteca de exercícios (tabela `exercises`) com lib/data/exercises.ts.
// Faz upsert por id e não apaga nada: exercícios antigos, sessões e cargas ficam como estão.
// Necessário sempre que entrar exercício novo, porque session_sets e user_exercise_weights
// têm FK para exercises.id.
//
//   npm run db:sync-exercises            → só mostra o que seria gravado
//   npm run db:sync-exercises -- --go    → grava
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { sql as rawSql } from "drizzle-orm";
import { exercises as exercisesTable } from "./schema";
import { exercises } from "../data/exercises";

const go = process.argv.includes("--go");
const db = drizzle(neon(process.env.DATABASE_URL!));

async function main() {
  const existing = await db.select({ id: exercisesTable.id }).from(exercisesTable);
  const existingIds = new Set(existing.map((e) => e.id));
  const toInsert = exercises.filter((e) => !existingIds.has(e.id));
  const toUpdate = exercises.filter((e) => existingIds.has(e.id));

  console.log(`No banco: ${existing.length} exercícios`);
  console.log(`A inserir: ${toInsert.length} · a atualizar: ${toUpdate.length} · a apagar: 0`);
  for (const e of toInsert) console.log(`  + ${e.id}  (${e.name})`);
  for (const e of toUpdate) console.log(`  ~ ${e.id}  (${e.name})`);

  if (!go) {
    console.log("\nSimulação. Rode com `-- --go` para gravar.");
    return;
  }

  await db
    .insert(exercisesTable)
    .values(
      exercises.map((e) => ({
        id:          e.id,
        name:        e.name,
        muscleGroup: e.muscleGroup,
        workoutType: e.workoutType,
        sets:        e.sets,
        repsScheme:  e.repsScheme,
        restSeconds: e.restSeconds,
        weightStep:  String(e.weightStep ?? 2.5),
        weightUnit:  e.weightUnit ?? "placa",
        gifUrl:      e.gifUrl ?? null,
      }))
    )
    .onConflictDoUpdate({
      target: exercisesTable.id,
      set: {
        name:        rawSql`excluded.name`,
        muscleGroup: rawSql`excluded.muscle_group`,
        workoutType: rawSql`excluded.workout_type`,
        sets:        rawSql`excluded.sets`,
        repsScheme:  rawSql`excluded.reps_scheme`,
        restSeconds: rawSql`excluded.rest_seconds`,
        weightStep:  rawSql`excluded.weight_step`,
        weightUnit:  rawSql`excluded.weight_unit`,
        gifUrl:      rawSql`excluded.gif_url`,
      },
    });

  const after = await db.select({ id: exercisesTable.id }).from(exercisesTable);
  console.log(`\n✅ Gravado. No banco agora: ${after.length} exercícios`);
}

main().catch((e) => { console.error(e); process.exit(1); });
