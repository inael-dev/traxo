"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ExerciseCard } from "./exercise-card";
import { RestTimer } from "./rest-timer";
import { ensureHydrated, useGymStore } from "@/store/gym-store";
import type { Exercise, WorkoutType } from "@/lib/data/types";
import { WORKOUT_META } from "@/lib/data/types";
import { getVideoUrl, VIDEO_CACHE } from "@/lib/data/media";

type Props = {
  type: WorkoutType;
  exercises: Exercise[];
};

// Guarda os vídeos do dia no aparelho enquanto há sinal, para tocarem sem
// travar (ou sem rede) na hora do exercício.
async function warmVideos(exercises: Exercise[]) {
  if (!("caches" in window)) return;
  const cache = await caches.open(VIDEO_CACHE);
  const urls = [...new Set(exercises.map(getVideoUrl).filter((u): u is string => !!u))];
  for (const url of urls) {
    if (await cache.match(url)) continue;
    try {
      const res = await fetch(url);
      if (res.status === 200) await cache.put(url, res);
    } catch {
      return; // sem rede agora; tenta de novo na próxima visita
    }
  }
}

export function WorkoutSession({ type, exercises }: Props) {
  const router = useRouter();
  const startWorkout = useGymStore((s) => s.startWorkout);
  const finishWorkout = useGymStore((s) => s.finishWorkout);
  const initWeights = useGymStore((s) => s.initWeights);
  const completedSets = useGymStore((s) => s.completedSets.length);

  const meta = WORKOUT_META[type];

  useEffect(() => {
    ensureHydrated();
    startWorkout(type);
    fetch("/api/weights")
      .then((res) => (res.ok ? res.json() : {}))
      .then(initWeights)
      .catch(() => {});
    warmVideos(exercises).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  const totalSets = exercises.reduce((acc, e) => acc + e.sets, 0);
  const progress = totalSets > 0 ? Math.min(100, (completedSets / totalSets) * 100) : 0;
  const allDone = totalSets > 0 && completedSets >= totalSets;

  function handleFinish() {
    finishWorkout();
    router.push("/");
  }

  return (
    <div className="flex flex-col min-h-[100svh] bg-background">
      {/* Header */}
      <div className="relative overflow-hidden pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-6 px-5">
        <Image
          src={meta.imageUrl}
          alt=""
          fill
          sizes="100vw"
          className="object-cover"
          style={{ filter: "brightness(0.3)" }}
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 to-black/70" />

        <div className="relative mb-5">
          <Link
            href="/"
            aria-label="Voltar para o início"
            className="w-11 h-11 rounded-full bg-white/15 flex items-center justify-center active:bg-white/25"
          >
            <ArrowLeft size={20} className="text-white" />
          </Link>
        </div>

        <div className="relative">
          <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: meta.accentColor }}>
            {meta.label}
          </span>
          <h1 className="text-3xl font-black text-white leading-tight mt-0.5">{meta.title}</h1>
        </div>
      </div>

      {/* Progresso fixo */}
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm px-5 py-3 border-b border-border">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="text-muted-foreground">Séries concluídas</span>
          <span className="font-bold tabular-nums">
            {completedSets}/{totalSets}
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={totalSets}
          aria-valuenow={completedSets}
          className="h-1.5 rounded-full bg-secondary overflow-hidden"
        >
          <div
            className="h-full rounded-full transition-[width] duration-300"
            style={{ width: `${progress}%`, backgroundColor: meta.accentColor }}
          />
        </div>
      </div>

      {/* Na ordem do plano, sem agrupar por músculo */}
      <div className="flex-1 px-4 py-4 space-y-3">
        {exercises.map((ex) => (
          <ExerciseCard key={ex.id} exercise={ex} accentColor={meta.accentColor} />
        ))}
      </div>

      {/* Finalizar treino (folga embaixo para o timer flutuante não cobrir) */}
      <div className="px-4 pt-2 pb-[calc(env(safe-area-inset-bottom)+6rem)]">
        <button
          type="button"
          onClick={handleFinish}
          className={
            allDone
              ? "w-full h-14 rounded-2xl text-base font-bold text-black/90 active:opacity-80"
              : "w-full h-14 rounded-2xl text-base font-bold bg-secondary text-foreground active:bg-accent"
          }
          style={allDone ? { backgroundColor: meta.accentColor } : undefined}
        >
          {allDone ? "Concluir treino" : "Encerrar treino"}
        </button>
      </div>

      <RestTimer />
    </div>
  );
}
