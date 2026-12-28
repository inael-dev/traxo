import { autenticarMuse, executar } from "@/lib/muse/auth";
import { resumoHoje } from "@/lib/muse/alimentacao";

export const dynamic = "force-dynamic";

/** GET /api/integracoes/muse/resumo/hoje: treino, refeições e lembretes do dia. */
export async function GET(req: Request) {
  const auth = autenticarMuse(req);
  if (auth instanceof Response) return auth;
  return executar("resumo/hoje", () => resumoHoje(auth.userId));
}
