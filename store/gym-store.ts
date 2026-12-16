import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Exercise, WorkoutType } from "@/lib/data/types";
import { enqueue } from "@/lib/sync";

type CompletedSet = {
  exerciseId: string;
  setIndex: number;
  timestamp: number;
};

type Session = { id: string; type: WorkoutType; startedAt: number };

type RestTimer = { exerciseName: string; endsAt: number; total: number };

// Depois disso, abrir o mesmo treino começa uma sessão nova.
const SESSION_MAX_AGE_MS = 6 * 60 * 60 * 1000;

type GymState = {
  weights: Record<string, number[]>; // exerciseId -> [kg por parte]
  session: Session | null;
  completedSets: CompletedSet[];
  timer: RestTimer | null;

  startWorkout: (type: WorkoutType) => void;
  finishWorkout: () => void;
  initWeights: (weights: Record<string, number[]>) => void;
  setWeight: (exerciseId: string, partIndex: number, kg: number) => void;

  /** Marca a próxima série do exercício e dispara o descanso. */
  completeNextSet: (exercise: Exercise) => void;
  /** Desfaz a última série marcada do exercício. */
  undoLastSet: (exercise: Exercise) => void;
  toggleSet: (exercise: Exercise, setIndex: number) => void;

  openRestTimer: (exerciseName: string, seconds: number) => void;
  addRest: (seconds: number) => void;
  dismissTimer: () => void;
};

const isSet = (c: CompletedSet, exerciseId: string, setIndex: number) =>
  c.exerciseId === exerciseId && c.setIndex === setIndex;

export const useGymStore = create<GymState>()(
  persist(
    (set, get) => {
      function mark(exercise: Exercise, setIndex: number) {
        const { session, weights } = get();
        set((s) => ({
          completedSets: [
            ...s.completedSets.filter((c) => !isSet(c, exercise.id, setIndex)),
            { exerciseId: exercise.id, setIndex, timestamp: Date.now() },
          ],
        }));
        if (session) {
          enqueue({
            t: "set",
            sessionId: session.id,
            exerciseId: exercise.id,
            setIndex,
            weight: weights[exercise.id]?.[0] ?? 0,
            reps: exercise.repsScheme[0]?.reps ?? 0,
          });
        }
      }

      function unmark(exercise: Exercise, setIndex: number) {
        const { session } = get();
        set((s) => ({
          completedSets: s.completedSets.filter((c) => !isSet(c, exercise.id, setIndex)),
        }));
        if (session) {
          enqueue({ t: "unset", sessionId: session.id, exerciseId: exercise.id, setIndex });
        }
      }

      return {
        weights: {},
        session: null,
        completedSets: [],
        timer: null,

        startWorkout: (type) => {
          const current = get().session;
          const fresh = current && Date.now() - current.startedAt < SESSION_MAX_AGE_MS;
          if (current && current.type === type && fresh) return; // retoma de onde parou

          const session: Session = { id: crypto.randomUUID(), type, startedAt: Date.now() };
          set({ session, completedSets: [], timer: null });
          enqueue({ t: "session", id: session.id, workoutType: type, startedAt: session.startedAt });
        },

        finishWorkout: () => {
          const { session } = get();
          if (session) enqueue({ t: "complete", sessionId: session.id, completedAt: Date.now() });
          set({ session: null, completedSets: [], timer: null });
        },

        // o que está no aparelho vence o que veio do servidor
        initWeights: (weights) => set((s) => ({ weights: { ...weights, ...s.weights } })),

        setWeight: (exerciseId, partIndex, kg) => {
          set((s) => {
            const next = [...(s.weights[exerciseId] ?? [])];
            next[partIndex] = kg;
            return { weights: { ...s.weights, [exerciseId]: next } };
          });
          enqueue({ t: "weight", exerciseId, partIndex, weight: kg });
        },

        completeNextSet: (exercise) => {
          const done = get().completedSets.filter((c) => c.exerciseId === exercise.id);
          const taken = new Set(done.map((c) => c.setIndex));
          let next = 0;
          while (taken.has(next)) next++;
          if (next >= exercise.sets) return;
          mark(exercise, next);
          get().openRestTimer(exercise.name, exercise.restSeconds);
        },

        undoLastSet: (exercise) => {
          const done = get().completedSets.filter((c) => c.exerciseId === exercise.id);
          if (done.length === 0) return;
          const last = done.reduce((a, b) => (b.timestamp > a.timestamp ? b : a));
          unmark(exercise, last.setIndex);
          set({ timer: null });
        },

        toggleSet: (exercise, setIndex) => {
          const already = get().completedSets.some((c) => isSet(c, exercise.id, setIndex));
          if (already) {
            unmark(exercise, setIndex);
          } else {
            mark(exercise, setIndex);
            get().openRestTimer(exercise.name, exercise.restSeconds);
          }
        },

        openRestTimer: (exerciseName, seconds) =>
          set({ timer: { exerciseName, endsAt: Date.now() + seconds * 1000, total: seconds } }),

        addRest: (seconds) =>
          set((s) =>
            s.timer
              ? {
                  timer: {
                    ...s.timer,
                    endsAt: Math.max(s.timer.endsAt, Date.now()) + seconds * 1000,
                    total: s.timer.total + seconds,
                  },
                }
              : {}
          ),

        dismissTimer: () => set({ timer: null }),
      };
    },
    {
      name: "gym-store",
      version: 2,
      storage: createJSONStorage(() => localStorage),
      // hidrata depois do primeiro render, para o HTML do servidor bater com o do cliente
      skipHydration: true,
      // Sessão e séries também ficam salvas: o iOS mata o app em segundo plano
      // entre uma série e outra, e ao voltar o treino continua de onde parou.
      partialize: (s) => ({
        weights: s.weights,
        session: s.session,
        completedSets: s.completedSets,
        timer: s.timer,
      }),
      migrate: (persisted) => {
        const old = persisted as { weights?: Record<string, number[]> } | undefined;
        return { weights: old?.weights ?? {}, session: null, completedSets: [], timer: null };
      },
    }
  )
);

/** Carrega o estado salvo no aparelho. Síncrono (localStorage) e idempotente. */
export function ensureHydrated() {
  if (!useGymStore.persist.hasHydrated()) useGymStore.persist.rehydrate();
}

/** Quantas séries do exercício já foram marcadas. */
export function useDoneCount(exerciseId: string): number {
  return useGymStore((s) => s.completedSets.filter((c) => c.exerciseId === exerciseId).length);
}
