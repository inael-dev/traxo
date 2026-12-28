import { autenticarMuse, executar } from "@/lib/muse/auth";
import { treinoHoje } from "@/lib/muse/treino";

export const dynamic = "force-dynamic";

/** GET /api/integracoes/muse/treino/hoje[?dia=1..5]: treino do dia, com última carga e séries já feitas. */
export async function GET(req: Request) {
  const auth = autenticarMuse(req);
  if (auth instanceof Response) return auth;
  const dia = new URL(req.url).searchParams.get("dia");
  return executar("treino/hoje", () => treinoHoje(auth.userId, dia));
}
