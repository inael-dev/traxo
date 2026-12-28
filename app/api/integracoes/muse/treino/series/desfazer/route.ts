import { autenticarMuse, executar, lerCorpo } from "@/lib/muse/auth";
import { desfazerSeries } from "@/lib/muse/treino";

export const dynamic = "force-dynamic";

/** POST /api/integracoes/muse/treino/series/desfazer: apaga séries lançadas, só as do próprio usuário. */
export async function POST(req: Request) {
  const auth = autenticarMuse(req);
  if (auth instanceof Response) return auth;
  const corpo = await lerCorpo(req);
  if (corpo instanceof Response) return corpo;
  return executar("treino/series/desfazer", () => desfazerSeries(auth.userId, corpo));
}
