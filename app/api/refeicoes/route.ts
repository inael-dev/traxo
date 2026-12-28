import { executar, lerCorpo } from "@/lib/muse/auth";
import { desmarcarRefeicao, marcacoesEm, marcarRefeicao } from "@/lib/muse/alimentacao";

export const dynamic = "force-dynamic";

// Marcações de refeição para as telas do app. Mesmo usuário das outras rotas.
const USER_ID = process.env.INAEL_USER_ID!;

/** Refeições marcadas hoje (Fortaleza): { data, feitas: [{ refeicao, opcao }] } */
export async function GET() {
  return executar("refeicoes", () => marcacoesEm(USER_ID));
}

/** Marca uma refeição: { refeicao, opcao? } */
export async function POST(req: Request) {
  const corpo = await lerCorpo(req);
  if (corpo instanceof Response) return corpo;
  return executar("refeicoes", () => marcarRefeicao(USER_ID, corpo));
}

/** Desmarca a refeição de hoje: ?refeicao= */
export async function DELETE(req: Request) {
  const refeicao = new URL(req.url).searchParams.get("refeicao");
  return executar("refeicoes", () => desmarcarRefeicao(USER_ID, refeicao, null));
}
