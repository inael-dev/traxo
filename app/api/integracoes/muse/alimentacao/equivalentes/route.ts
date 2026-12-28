import { autenticarMuse, executar } from "@/lib/muse/auth";
import { equivalentes } from "@/lib/muse/alimentacao";

export const dynamic = "force-dynamic";

/** GET /api/integracoes/muse/alimentacao/equivalentes?grupo=...: trocas de 1 porção do grupo. Não lê o banco. */
export async function GET(req: Request) {
  const auth = autenticarMuse(req);
  if (auth instanceof Response) return auth;
  const grupo = new URL(req.url).searchParams.get("grupo");
  return executar("alimentacao/equivalentes", async () => equivalentes(grupo));
}
