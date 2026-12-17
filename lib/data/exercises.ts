import type { Exercise, RepsScheme, WorkoutType } from "./types";

type Def = {
  id: string;
  name: string;
  muscleGroup: string;
  sets: number;
  reps: RepsScheme;
  restSeconds?: number;
  weightStep?: number;
  weightUnit?: string;
  videoKey?: string;
};

const range = (reps: number, repsMax: number, extra?: Partial<RepsScheme>): RepsScheme => ({
  reps,
  repsMax,
  ...extra,
});

// Halteres: carga por lado, de 2 em 2 kg. Barra: carga total.
const HALTER = { weightStep: 2, weightUnit: "kg/l" } as const;
const BARRA = { weightUnit: "total" } as const;

const PLAN: Record<WorkoutType, Def[]> = {
  // ─── DIA 1 — SUPERIOR ────────────────────────────────────────────────────
  "1": [
    { id: "d1-supino-reto", name: "Supino reto com barra", muscleGroup: "Peitoral", sets: 4, reps: range(6, 10), restSeconds: 90, ...BARRA, videoKey: "supino-reto-barra" },
    // Sem vídeo: a pasta não tem remada na máquina.
    { id: "d1-remada-maquina", name: "Remada na máquina (ou cavalinho com apoio)", muscleGroup: "Costas", sets: 3, reps: range(8, 10), restSeconds: 90 },
    { id: "d1-desenvolvimento-halteres", name: "Desenvolvimento com halteres", muscleGroup: "Ombro", sets: 3, reps: range(8, 12), ...HALTER, videoKey: "desenvolvimento-halteres" },
    { id: "d1-puxada-frontal", name: "Puxada frontal na polia", muscleGroup: "Costas", sets: 3, reps: range(8, 12), videoKey: "puxada-frontal" },
    { id: "d1-elevacao-lateral", name: "Elevação lateral", muscleGroup: "Ombro", sets: 3, reps: range(12, 15), ...HALTER, videoKey: "elevacao-lateral" },
    { id: "d1-triceps-corda", name: "Tríceps corda", muscleGroup: "Tríceps", sets: 2, reps: range(10, 15), videoKey: "triceps-corda" },
    { id: "d1-rosca-direta", name: "Rosca direta", muscleGroup: "Bíceps", sets: 2, reps: range(10, 15), ...BARRA, videoKey: "rosca-direta" },
  ],

  // ─── DIA 2 — INFERIOR ────────────────────────────────────────────────────
  "2": [
    { id: "d2-hack", name: "Hack", muscleGroup: "Quadríceps", sets: 3, reps: range(6, 10), restSeconds: 90, weightStep: 5, videoKey: "hack" },
    { id: "d2-stiff", name: "Stiff com barra", muscleGroup: "Posterior", sets: 3, reps: range(8, 10, { note: "carga leve até a semana 3" }), restSeconds: 90, ...BARRA, videoKey: "stiff-barra" },
    { id: "d2-leg-press", name: "Leg press", muscleGroup: "Quadríceps", sets: 3, reps: range(10, 12), restSeconds: 90, weightStep: 5, videoKey: "leg-press" },
    // Sem vídeo: a pasta não tem cadeira flexora.
    { id: "d2-cadeira-flexora", name: "Cadeira flexora (sentada)", muscleGroup: "Posterior", sets: 3, reps: range(10, 15), restSeconds: 90 },
    { id: "d2-panturrilha-em-pe", name: "Panturrilha em pé", muscleGroup: "Panturrilha", sets: 4, reps: range(10, 15), restSeconds: 90, videoKey: "panturrilha-em-pe" },
    { id: "d2-prancha", name: "Prancha", muscleGroup: "Abdômen", sets: 3, reps: range(30, 60, { unit: "s" }), videoKey: "prancha" },
  ],

  // ─── DIA 3 — EMPURRAR (peito, ombro, tríceps) ────────────────────────────
  "3": [
    { id: "d3-supino-inclinado-halteres", name: "Supino inclinado com halteres", muscleGroup: "Peitoral", sets: 4, reps: range(8, 12), restSeconds: 90, ...HALTER, videoKey: "supino-inclinado-halteres" },
    // Vídeo é no Smith: a pasta não tem a máquina articulada.
    { id: "d3-desenvolvimento-maquina", name: "Desenvolvimento na máquina", muscleGroup: "Ombro", sets: 3, reps: range(8, 12), videoKey: "desenvolvimento-smith" },
    { id: "d3-crucifixo-maquina", name: "Crucifixo na máquina (ou crossover)", muscleGroup: "Peitoral", sets: 3, reps: range(12, 15), videoKey: "crucifixo-maquina" },
    { id: "d3-elevacao-lateral", name: "Elevação lateral", muscleGroup: "Ombro", sets: 4, reps: range(12, 15), ...HALTER, videoKey: "elevacao-lateral" },
    { id: "d3-triceps-frances", name: "Tríceps francês (ou testa)", muscleGroup: "Tríceps", sets: 3, reps: range(10, 12), ...HALTER, videoKey: "triceps-frances" },
    { id: "d3-triceps-corda", name: "Tríceps corda", muscleGroup: "Tríceps", sets: 2, reps: range(12, 15), videoKey: "triceps-corda" },
  ],

  // ─── DIA 4 — PUXAR (costas, bíceps) ──────────────────────────────────────
  "4": [
    // Vídeo é da puxada frontal: mesmo movimento, só muda a pegada (triângulo).
    { id: "d4-puxada-neutra", name: "Puxada na polia com pegada neutra", muscleGroup: "Costas", sets: 3, reps: range(6, 10), restSeconds: 90, videoKey: "puxada-frontal" },
    { id: "d4-remada-baixa", name: "Remada baixa no cabo", muscleGroup: "Costas", sets: 3, reps: range(8, 12), videoKey: "remada-baixa" },
    { id: "d4-remada-unilateral", name: "Remada unilateral com halter", muscleGroup: "Costas", sets: 3, reps: range(10, 12), ...HALTER, videoKey: "remada-unilateral" },
    // Sem vídeo: a pasta não tem crucifixo inverso.
    { id: "d4-crucifixo-inverso", name: "Crucifixo inverso na máquina", muscleGroup: "Ombro", sets: 3, reps: range(12, 15) },
    // Mesmo vídeo da rosca direta: ele mostra a barra reta e a barra W.
    { id: "d4-rosca-barra-w", name: "Rosca com barra W", muscleGroup: "Bíceps", sets: 3, reps: range(8, 12), ...BARRA, videoKey: "rosca-direta" },
    { id: "d4-rosca-martelo", name: "Rosca martelo", muscleGroup: "Bíceps", sets: 2, reps: range(10, 15), ...HALTER, videoKey: "rosca-martelo" },
  ],

  // ─── DIA 5 — PERNAS ──────────────────────────────────────────────────────
  "5": [
    { id: "d5-leg-press", name: "Leg press", muscleGroup: "Quadríceps", sets: 3, reps: range(8, 12), restSeconds: 90, weightStep: 5, videoKey: "leg-press" },
    { id: "d5-agachamento-bulgaro", name: "Agachamento búlgaro (ou afundo com apoio)", muscleGroup: "Quadríceps", sets: 3, reps: range(8, 12, { note: "por perna" }), restSeconds: 90, ...HALTER, videoKey: "agachamento-bulgaro" },
    { id: "d5-elevacao-pelvica", name: "Elevação pélvica", muscleGroup: "Glúteo", sets: 3, reps: range(8, 12), restSeconds: 90, ...BARRA, videoKey: "elevacao-pelvica" },
    { id: "d5-cadeira-extensora", name: "Cadeira extensora", muscleGroup: "Quadríceps", sets: 3, reps: range(12, 15), restSeconds: 90, videoKey: "cadeira-extensora" },
    // Sem vídeo: a pasta não tem cadeira flexora.
    { id: "d5-cadeira-flexora", name: "Cadeira flexora (sentada)", muscleGroup: "Posterior", sets: 3, reps: range(10, 15), restSeconds: 90 },
    { id: "d5-panturrilha-em-pe", name: "Panturrilha em pé (ou no leg press)", muscleGroup: "Panturrilha", sets: 4, reps: range(10, 15), restSeconds: 90, videoKey: "panturrilha-em-pe" },
    { id: "d5-abdominal-polia", name: "Abdominal na polia", muscleGroup: "Abdômen", sets: 3, reps: range(10, 15), videoKey: "abdominal-polia" },
  ],
};

export const exercises: Exercise[] = (Object.keys(PLAN) as WorkoutType[]).flatMap((type) =>
  PLAN[type].map(({ reps, restSeconds, ...def }) => ({
    ...def,
    workoutType: type,
    repsScheme: [reps],
    restSeconds: restSeconds ?? 60,
  }))
);

export function getExercisesByWorkout(type: WorkoutType): Exercise[] {
  return exercises.filter((e) => e.workoutType === type);
}

export function countByWorkout(type: WorkoutType): number {
  return exercises.filter((e) => e.workoutType === type).length;
}
