import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { userExerciseWeights } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

const USER_ID = process.env.INAEL_USER_ID!;

// exerciseId -> [carga por parte]
export async function GET() {
  const rows = await db
    .select({
      exerciseId: userExerciseWeights.exerciseId,
      partIndex: userExerciseWeights.partIndex,
      weight: userExerciseWeights.weight,
    })
    .from(userExerciseWeights)
    .where(eq(userExerciseWeights.userId, USER_ID));

  const result: Record<string, number[]> = {};
  for (const row of rows) {
    if (!result[row.exerciseId]) result[row.exerciseId] = [];
    result[row.exerciseId][row.partIndex] = Number(row.weight);
  }
  return Response.json(result);
}
