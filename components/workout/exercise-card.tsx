"use client";
import Image from "next/image";
import Link from "next/link";
import { Check, ChevronRight, Play, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGymStore, useDoneCount } from "@/store/gym-store";
import { BisetLabel } from "./biset-scheme";
import { WeightInput } from "./weight-input";
import type { Exercise } from "@/lib/data/types";
import { getPosterUrl } from "@/lib/data/media";

type Props = { exercise: Exercise; accentColor?: string };

export function ExerciseCard({ exercise, accentColor = "#E08060" }: Props) {
  const completeNextSet = useGymStore((s) => s.completeNextSet);
  const undoLastSet = useGymStore((s) => s.undoLastSet);
  const done = useDoneCount(exercise.id);
  const allDone = done >= exercise.sets;

  const poster = getPosterUrl(exercise);
  const href = `/workout/${exercise.workoutType}/exercise/${exercise.id}`;
  const isBiset = exercise.repsScheme.length > 1;

  return (
    <div
      className={cn(
        "rounded-[18px] border bg-card p-3 transition-colors",
        allDone ? "border-white/10" : "border-border"
      )}
      style={allDone ? { backgroundColor: accentColor + "14" } : undefined}
    >
      <div className="flex gap-3">
        {/* Capa do vídeo → detalhe */}
        <Link
          href={href}
          aria-label={`Ver execução: ${exercise.name}`}
          className="relative w-[68px] h-[92px] shrink-0 rounded-xl overflow-hidden bg-secondary active:opacity-80"
        >
          {poster ? (
            <>
              <Image src={poster} alt="" fill sizes="68px" className="object-cover" unoptimized />
              <span className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-black/60 flex items-center justify-center">
                <Play size={10} className="text-white translate-x-px" fill="currentColor" />
              </span>
            </>
          ) : (
            <span
              className="absolute inset-0 flex items-center justify-center text-2xl font-black opacity-40"
              style={{ color: accentColor }}
            >
              {exercise.name.charAt(0)}
            </span>
          )}
        </Link>

        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
          <Link href={href} className="block active:opacity-70">
            <div className="flex items-start gap-1">
              <h3
                className={cn(
                  "flex-1 font-semibold text-[15px] leading-snug",
                  allDone && "text-muted-foreground line-through"
                )}
              >
                {exercise.name}
              </h3>
              <ChevronRight size={16} className="text-muted-foreground shrink-0 mt-0.5" />
            </div>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <BisetLabel repsScheme={exercise.repsScheme} sets={exercise.sets} />
              <span aria-hidden>·</span>
              <span>{exercise.restSeconds}s descanso</span>
            </p>
          </Link>

          {!isBiset && (
            <div className="flex justify-end mt-1">
              <WeightInput exerciseId={exercise.id} partIndex={0} step={exercise.weightStep} unit={exercise.weightUnit} />
            </div>
          )}
        </div>
      </div>

      {isBiset && (
        <div className="mt-3 space-y-2">
          {exercise.repsScheme.map((part, i) => (
            <div key={i} className="flex items-center justify-between">
              <span className={cn("text-xs font-semibold", i === 0 ? "text-foreground/90" : "text-amber-400")}>
                {part.reps} reps
                {part.note && <span className="ml-1.5 font-normal italic text-amber-500/80">{part.note}</span>}
              </span>
              <WeightInput exerciseId={exercise.id} partIndex={i} step={exercise.weightStep} unit={exercise.weightUnit} />
            </div>
          ))}
        </div>
      )}

      {/* Progresso das séries */}
      <div className="flex gap-1.5 mt-3 mb-2.5" aria-hidden>
        {Array.from({ length: exercise.sets }, (_, i) => (
          <div key={i} className="flex-1 h-1 rounded-full overflow-hidden bg-secondary">
            {i < done && (
              <div
                className="h-full w-full rounded-full"
                style={{
                  backgroundColor: accentColor,
                  animation: i === done - 1 ? "dash-fill 0.25s ease-out" : undefined,
                }}
              />
            )}
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          disabled={allDone}
          onClick={() => completeNextSet(exercise)}
          className={cn(
            "flex-1 h-12 rounded-2xl flex items-center justify-center gap-2 text-sm font-bold touch-manipulation transition-colors",
            allDone ? "text-foreground/80" : "text-black/90 active:opacity-80"
          )}
          style={{ backgroundColor: allDone ? accentColor + "40" : accentColor }}
        >
          <Check size={16} strokeWidth={3} />
          {allDone ? "Concluído" : `Concluir série ${done + 1} de ${exercise.sets}`}
        </button>
        {done > 0 && (
          <button
            type="button"
            onClick={() => undoLastSet(exercise)}
            aria-label="Desfazer última série"
            className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center text-muted-foreground active:bg-accent touch-manipulation"
          >
            <Undo2 size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
