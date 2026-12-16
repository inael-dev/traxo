"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { ensureHydrated, useGymStore, useDoneCount } from "@/store/gym-store";
import { RestTimer } from "./rest-timer";
import { WeightInput } from "./weight-input";
import { ExerciseVideo } from "./exercise-video";
import { formatReps } from "./biset-scheme";
import type { Exercise, WorkoutType } from "@/lib/data/types";
import { WORKOUT_META } from "@/lib/data/types";
import { getPosterUrl, getVideoUrl } from "@/lib/data/media";

type Props = {
  type: WorkoutType;
  exercises: Exercise[];
  currentIndex: number;
};

export function ExerciseDetailPage({ type, exercises, currentIndex }: Props) {
  const router = useRouter();
  const meta = WORKOUT_META[type];
  const exercise = exercises[currentIndex];
  const prevEx = currentIndex > 0 ? exercises[currentIndex - 1] : null;
  const nextEx = currentIndex < exercises.length - 1 ? exercises[currentIndex + 1] : null;
  const isBiset = exercise.repsScheme.length > 1;
  const videoUrl = getVideoUrl(exercise);

  const startWorkout = useGymStore((s) => s.startWorkout);
  const finishWorkout = useGymStore((s) => s.finishWorkout);
  const completeNextSet = useGymStore((s) => s.completeNextSet);
  const toggleSet = useGymStore((s) => s.toggleSet);
  const completedSets = useGymStore((s) => s.completedSets);
  const done = useDoneCount(exercise.id);
  const allDone = done >= exercise.sets;

  // Abrir direto nesta tela (link salvo, recarregar) também inicia/retoma a sessão.
  useEffect(() => {
    ensureHydrated();
    startWorkout(type);
  }, [type, startWorkout]);

  function handleFinish() {
    finishWorkout();
    router.push("/");
  }

  const first = exercise.repsScheme[0];
  const accent = meta.accentColor;

  return (
    <div className="flex flex-col min-h-[100svh] bg-background">
      {/* Header */}
      <header className="flex items-center gap-3 px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-3">
        <Link
          href={`/workout/${type}`}
          aria-label="Voltar para a lista"
          className="w-11 h-11 rounded-full bg-secondary flex items-center justify-center shrink-0 active:bg-accent"
        >
          <ArrowLeft size={20} />
        </Link>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: accent }}>
            {meta.label} · {currentIndex + 1} de {exercises.length}
          </p>
          <h1 className="font-bold text-[17px] leading-tight truncate">{exercise.name}</h1>
        </div>
      </header>

      {/* Vídeo: inteiro na tela, sem cortar */}
      <div className="relative w-full h-[40svh] min-h-[240px] bg-[#1d2327] overflow-hidden">
        {videoUrl ? (
          <ExerciseVideo key={videoUrl} src={videoUrl} poster={getPosterUrl(exercise)} label={exercise.name} />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2" style={{ backgroundColor: accent + "14" }}>
            <span className="text-7xl font-black opacity-25" style={{ color: accent }}>
              {exercise.name.charAt(0)}
            </span>
            <span className="text-xs text-muted-foreground">Sem vídeo para este exercício</span>
          </div>
        )}
        <span
          className="absolute bottom-3 left-3 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest backdrop-blur-sm pointer-events-none"
          style={{ backgroundColor: accent + "33", color: accent }}
        >
          {exercise.muscleGroup}
        </span>
      </div>

      {/* Esquema + carga */}
      <div className="flex-1 px-5 py-5 space-y-5">
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Séries" value={String(exercise.sets)} />
          <Stat
            label={first.unit ? "Tempo" : "Reps"}
            value={isBiset ? exercise.repsScheme.map(formatReps).join("→") : formatReps(first)}
            hint={!isBiset ? first.note : undefined}
          />
          <Stat label="Descanso" value={`${exercise.restSeconds}s`} />
        </div>

        {isBiset ? (
          <div className="space-y-3">
            {exercise.repsScheme.map((part, i) => (
              <div key={i} className="flex items-center justify-between">
                <span className={cn("text-sm font-semibold", i === 0 ? "text-foreground" : "text-amber-400")}>
                  {formatReps(part)} reps
                  {part.note && (
                    <span className="text-[11px] text-muted-foreground font-normal ml-1.5 italic">{part.note}</span>
                  )}
                </span>
                <WeightInput exerciseId={exercise.id} partIndex={i} step={exercise.weightStep} unit={exercise.weightUnit} />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest">Carga</p>
            <WeightInput exerciseId={exercise.id} partIndex={0} step={exercise.weightStep} unit={exercise.weightUnit} size="lg" />
          </div>
        )}
      </div>

      {/* Ações na zona do polegar */}
      <div className="sticky bottom-0 bg-background/95 backdrop-blur-sm border-t border-border px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] space-y-2.5">
        <RestTimer variant="inline" />

        <div className="flex gap-2">
          {Array.from({ length: exercise.sets }, (_, i) => {
            const setDone = completedSets.some((c) => c.exerciseId === exercise.id && c.setIndex === i);
            return (
              <button
                key={i}
                type="button"
                onClick={() => toggleSet(exercise, i)}
                aria-pressed={setDone}
                aria-label={`Série ${i + 1}${setDone ? ", concluída" : ""}`}
                className={cn(
                  "flex-1 h-11 rounded-xl flex items-center justify-center gap-1.5 text-sm font-bold touch-manipulation transition-colors",
                  !setDone && "bg-secondary text-muted-foreground active:bg-accent"
                )}
                style={setDone ? { backgroundColor: accent + "33", color: accent } : undefined}
              >
                {setDone && <Check size={14} strokeWidth={3} />}
                {i + 1}
              </button>
            );
          })}
        </div>

        <div className="flex gap-2">
          {prevEx && (
            <Link
              href={`/workout/${type}/exercise/${prevEx.id}`}
              aria-label={`Anterior: ${prevEx.name}`}
              className="w-14 h-14 rounded-2xl bg-secondary flex items-center justify-center text-muted-foreground active:bg-accent shrink-0"
            >
              <ChevronLeft size={22} />
            </Link>
          )}

          {!allDone ? (
            <button
              type="button"
              onClick={() => completeNextSet(exercise)}
              className="flex-1 h-14 rounded-2xl flex items-center justify-center gap-2 text-base font-bold text-black/90 active:opacity-80 touch-manipulation"
              style={{ backgroundColor: accent }}
            >
              <Check size={18} strokeWidth={3} />
              Concluir série {done + 1} de {exercise.sets}
            </button>
          ) : nextEx ? (
            <Link
              href={`/workout/${type}/exercise/${nextEx.id}`}
              className="flex-1 h-14 rounded-2xl flex items-center justify-center gap-1 px-4 text-base font-bold text-black/90 active:opacity-80 min-w-0"
              style={{ backgroundColor: accent }}
            >
              <span className="truncate">Próximo: {nextEx.name}</span>
              <ChevronRight size={20} className="shrink-0" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="flex-1 h-14 rounded-2xl text-base font-bold text-black/90 active:opacity-80"
              style={{ backgroundColor: accent }}
            >
              Concluir treino
            </button>
          )}

          {!allDone && nextEx && (
            <Link
              href={`/workout/${type}/exercise/${nextEx.id}`}
              aria-label={`Próximo: ${nextEx.name}`}
              className="w-14 h-14 rounded-2xl bg-secondary flex items-center justify-center text-muted-foreground active:bg-accent shrink-0"
            >
              <ChevronRight size={22} />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl bg-card border border-border px-3 py-3 text-center">
      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{label}</p>
      <p className="text-xl font-black tabular-nums mt-0.5 leading-tight">{value}</p>
      {hint && <p className="text-[10px] text-muted-foreground mt-0.5">{hint}</p>}
    </div>
  );
}
