import { autenticarMuse, executar } from "@/lib/muse/auth";
import { alimentacaoAgora } from "@/lib/muse/alimentacao";

export const dynamic = "force-dynamic";

/** GET /api/integracoes/muse/alimentacao/agora[?refeicao=...]: o que comer na refeição da hora. */
export async function GET(req: Request) {
  const auth = autenticarMuse(req);
  if (auth instanceof Response) return auth;
  const refeicao = new URL(req.url).searchParams.get("refeicao");
  return executar("alimentacao/agora", () => alimentacaoAgora(auth.userId, refeicao));
}
