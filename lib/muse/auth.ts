import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

// Integração com o Muse (assistente no WhatsApp).
//
// Variáveis de ambiente (Vercel):
//   MUSE_API_KEY_SHA256  sha256 em hex da chave que o Muse manda em X-Muse-Key.
//                        Só o hash fica no servidor.
//   MUSE_OPERADORES      telefones que podem usar, só dígitos com DDI, separados por vírgula.
//   INAEL_USER_ID        usuário dono dos dados.
// Faltando qualquer uma, a integração fica desligada (404).
//
// O telefone em X-Muse-Operador vem do Muse: vale o quanto o Muse for confiável.
// A chave é o que protege; a lista de telefones limita quem, dentro do Muse, pode usar.

export const HEADER_CHAVE = "x-muse-key";
export const HEADER_OPERADOR = "x-muse-operador";

type Env = Record<string, string | undefined>;

export type ConfigMuse = { hash: Buffer; operadores: Set<string>; userId: string };
export type OperadorMuse = { operador: string; userId: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function ehUuid(v: unknown): v is string {
  return typeof v === "string" && UUID.test(v);
}

export function soDigitos(s: string) {
  return String(s ?? "").replace(/\D/g, "");
}

export function lerConfig(env: Env = process.env): ConfigMuse | null {
  const hex = (env.MUSE_API_KEY_SHA256 ?? "").trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(hex)) return null;
  const operadores = new Set(
    (env.MUSE_OPERADORES ?? "").split(",").map(soDigitos).filter((t) => t.length >= 10)
  );
  if (operadores.size === 0) return null;
  const userId = (env.INAEL_USER_ID ?? "").trim();
  if (!ehUuid(userId)) return null;
  return { hash: Buffer.from(hex, "hex"), operadores, userId };
}

/** Compara a chave recebida com o hash guardado, em tempo constante. */
export function chaveConfere(chave: string, hash: Buffer): boolean {
  if (!chave || chave.length > 256) return false;
  const recebido = createHash("sha256").update(chave, "utf8").digest();
  return recebido.length === hash.length && timingSafeEqual(recebido, hash);
}

export function respostaMuse(status: number, corpo: unknown) {
  return NextResponse.json(corpo, { status, headers: { "Cache-Control": "no-store" } });
}

export const erroMuse = (status: number, mensagem: string) => respostaMuse(status, { error: mensagem });

/** Confere chave e operador. Devolve o operador ou a resposta de erro pronta. */
export function autenticarMuse(req: Request, env: Env = process.env): OperadorMuse | NextResponse {
  const cfg = lerConfig(env);
  // desligada: responde como rota inexistente
  if (!cfg) return erroMuse(404, "Não encontrado.");
  if (!chaveConfere(req.headers.get(HEADER_CHAVE) ?? "", cfg.hash)) return erroMuse(401, "Chave inválida.");
  const operador = soDigitos(req.headers.get(HEADER_OPERADOR) ?? "");
  if (!cfg.operadores.has(operador)) return erroMuse(403, "Este número não tem acesso.");
  return { operador, userId: cfg.userId };
}

/** Lê o corpo JSON com limite de tamanho. */
export async function lerCorpo(
  req: Request,
  limiteBytes = 4096
): Promise<Record<string, unknown> | NextResponse> {
  const texto = await req.text();
  if (Buffer.byteLength(texto, "utf8") > limiteBytes) return erroMuse(413, "Mensagem grande demais.");
  try {
    const corpo = JSON.parse(texto);
    if (!corpo || typeof corpo !== "object" || Array.isArray(corpo)) return erroMuse(400, "Corpo inválido.");
    return corpo as Record<string, unknown>;
  } catch {
    return erroMuse(400, "Corpo inválido.");
  }
}

/** Erro de validação: vira 400 com a mensagem. */
export class ErroEntrada extends Error {}

/**
 * Roda a parte da rota que valida e toca o banco.
 * ErroEntrada vira 400; qualquer outra falha vira 503, sem detalhe na resposta.
 */
export async function executar(rota: string, fn: () => Promise<unknown>): Promise<NextResponse> {
  try {
    return respostaMuse(200, await fn());
  } catch (err) {
    if (err instanceof ErroEntrada) return erroMuse(400, err.message);
    console.error(`muse ${rota}: falha`, err instanceof Error ? err.message : "erro desconhecido");
    return erroMuse(503, "Não consegui acessar os dados agora. Tente de novo.");
  }
}
