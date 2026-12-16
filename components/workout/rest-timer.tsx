"use client";
import { useEffect, useState } from "react";
import { Timer, X } from "lucide-react";
import { useGymStore } from "@/store/gym-store";

// Descanso em barra compacta: não cobre a tela, então dá para ajustar a carga
// ou ver o vídeo enquanto conta. O tempo vem do horário de término, não de um
// contador, e por isso continua certo se o celular bloquear.
//   floating → flutua no rodapé (lista de exercícios)
//   inline   → ocupa lugar no layout (barra de ações do detalhe)
export function RestTimer({ variant = "floating" }: { variant?: "floating" | "inline" }) {
  const timer = useGymStore((s) => s.timer);
  const dismiss = useGymStore((s) => s.dismissTimer);
  const addRest = useGymStore((s) => s.addRest);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!timer) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [timer]);

  const remainingMs = timer ? timer.endsAt - now : 0;
  const finished = !!timer && remainingMs <= 0;

  useEffect(() => {
    if (!finished) return;
    navigator.vibrate?.([180, 90, 180]);
    const id = setTimeout(dismiss, 4000);
    return () => clearTimeout(id);
  }, [finished, dismiss]);

  if (!timer) return null;

  const remaining = Math.max(0, Math.ceil(remainingMs / 1000));
  const pct = Math.min(1, Math.max(0, remainingMs / (timer.total * 1000)));
  const mins = Math.floor(remaining / 60);
  const secs = String(remaining % 60).padStart(2, "0");

  return (
    <div
      role="timer"
      aria-live="off"
      className={
        variant === "floating"
          ? "fixed inset-x-3 z-50 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] mx-auto max-w-md"
          : undefined
      }
    >
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-card/95 backdrop-blur-md shadow-xl shadow-black/50">
        <div className="flex items-center gap-3 pl-4 pr-2 py-2">
          <Timer size={18} className={finished ? "text-emerald-400" : "text-primary"} />
          <div className="flex-1 min-w-0">
            <p className="text-[11px] uppercase tracking-widest text-muted-foreground truncate">
              {finished ? "Descanso concluído" : `Descanso · ${timer.exerciseName}`}
            </p>
            <p className="text-2xl font-black tabular-nums leading-tight">
              {finished ? "Bora!" : `${mins}:${secs}`}
            </p>
          </div>
          {!finished && (
            <button
              type="button"
              onClick={() => addRest(15)}
              className="h-11 px-3 rounded-xl bg-secondary text-sm font-semibold tabular-nums active:bg-accent"
            >
              +15s
            </button>
          )}
          <button
            type="button"
            onClick={dismiss}
            aria-label={finished ? "Fechar" : "Pular descanso"}
            className="h-11 w-11 rounded-xl flex items-center justify-center text-muted-foreground active:bg-accent active:text-foreground"
          >
            <X size={20} />
          </button>
        </div>
        <div className="h-1 bg-secondary">
          <div
            className={finished ? "h-full bg-emerald-400" : "h-full bg-primary transition-[width] duration-300 ease-linear"}
            style={{ width: finished ? "100%" : `${pct * 100}%` }}
          />
        </div>
      </div>
    </div>
  );
}
