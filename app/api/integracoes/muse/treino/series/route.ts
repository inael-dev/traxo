import { autenticarMuse, executar, lerCorpo } from "@/lib/muse/auth";
import { lancarSeries } from "@/lib/muse/treino";

export const dynamic = "force-dynamic";

/** POST /api/integracoes/muse/treino/series: lança séries de um exercício na sessão de hoje. */
export async function POST(req: Request) {
  const auth = autenticarMuse(req);
  if (auth instanceof Response) return auth;
  const corpo = await lerCorpo(req);
  if (corpo instanceof Response) return corpo;
  return executar("treino/series", () => lancarSeries(auth.userId, corpo));
}
