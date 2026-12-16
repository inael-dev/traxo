// Fila local de gravações. A tela nunca espera a rede: cada ação entra na fila
// (persistida no localStorage) e é enviada em lote para /api/sync, com novas
// tentativas quando o sinal volta.

export type SyncOp =
  | { t: "session"; id: string; workoutType: string; startedAt: number }
  | { t: "set"; sessionId: string; exerciseId: string; setIndex: number; weight: number; reps: number }
  | { t: "unset"; sessionId: string; exerciseId: string; setIndex: number }
  | { t: "complete"; sessionId: string; completedAt: number }
  | { t: "weight"; exerciseId: string; partIndex: number; weight: number };

const KEY = "traxo-outbox";
const FLUSH_DELAY_MS = 400;
const RETRY_MIN_MS = 3000;
const RETRY_MAX_MS = 30000;

let flushing = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let retryMs = RETRY_MIN_MS;
let listening = false;

function read(): SyncOp[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

function write(ops: SyncOp[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ops));
  } catch {
    // sem espaço ou modo privado: segue só em memória nesta chamada
  }
}

function schedule(ms: number) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(flush, ms);
}

function listen() {
  if (listening || typeof window === "undefined") return;
  listening = true;
  window.addEventListener("online", () => schedule(0));
  document.addEventListener("visibilitychange", () => schedule(0));
}

export function enqueue(op: SyncOp) {
  if (typeof window === "undefined") return;
  listen();
  let ops = read();
  if (op.t === "weight" && !flushing) {
    // só a última carga de cada exercício importa (nunca durante um envio:
    // o lote em voo é removido pela posição na fila)
    ops = ops.filter(
      (o) => !(o.t === "weight" && o.exerciseId === op.exerciseId && o.partIndex === op.partIndex)
    );
  }
  ops.push(op);
  write(ops);
  schedule(FLUSH_DELAY_MS);
}

export async function flush() {
  if (typeof window === "undefined" || flushing) return;
  listen();
  const batch = read();
  if (batch.length === 0) return;

  flushing = true;
  let ok = false;
  let done = batch.length;
  try {
    const res = await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ops: batch }),
      keepalive: true,
    });
    // 4xx = lote inválido: descarta para não travar a fila para sempre
    ok = res.ok || (res.status >= 400 && res.status < 500);
    if (res.status === 503) {
      // o servidor gravou só o começo do lote; o resto fica para a próxima
      const body = await res.json().catch(() => null);
      done = typeof body?.done === "number" ? body.done : 0;
    }
  } catch {
    ok = false;
    done = 0;
  }
  flushing = false;

  // tira só o que foi gravado; o que entrou durante o envio continua
  if (ok || done > 0) write(read().slice(ok ? batch.length : done));

  if (ok) {
    retryMs = RETRY_MIN_MS;
    if (read().length > 0) schedule(0);
  } else {
    schedule(retryMs);
    retryMs = Math.min(retryMs * 2, RETRY_MAX_MS);
  }
}
