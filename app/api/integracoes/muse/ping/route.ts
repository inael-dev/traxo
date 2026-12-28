import { autenticarMuse, respostaMuse } from "@/lib/muse/auth";

export const dynamic = "force-dynamic";

/** GET /api/integracoes/muse/ping: testa chave e operador. Não lê o banco. */
export async function GET(req: Request) {
  const auth = autenticarMuse(req);
  if (auth instanceof Response) return auth;
  return respostaMuse(200, { ok: true, sistema: "traxo", versao: "1" });
}
