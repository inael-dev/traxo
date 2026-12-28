import { autenticarMuse, executar, lerCorpo } from "@/lib/muse/auth";
import { desmarcarRefeicao, marcarRefeicao } from "@/lib/muse/alimentacao";

export const dynamic = "force-dynamic";

/** POST /api/integracoes/muse/alimentacao/refeicoes: marca uma refeição como feita (hoje ou ontem). */
export async function POST(req: Request) {
  const auth = autenticarMuse(req);
  if (auth instanceof Response) return auth;
  const corpo = await lerCorpo(req);
  if (corpo instanceof Response) return corpo;
  return executar("alimentacao/refeicoes", () => marcarRefeicao(auth.userId, corpo));
}

/** DELETE /api/integracoes/muse/alimentacao/refeicoes?refeicao=...[&data=AAAA-MM-DD]: remove a marcação. */
export async function DELETE(req: Request) {
  const auth = autenticarMuse(req);
  if (auth instanceof Response) return auth;
  const q = new URL(req.url).searchParams;
  return executar("alimentacao/refeicoes", () => desmarcarRefeicao(auth.userId, q.get("refeicao"), q.get("data")));
}
