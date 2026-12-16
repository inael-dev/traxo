export type WorkoutType = "1" | "2" | "3" | "4" | "5";

export type RepsScheme = {
  reps: number;     // mínimo da faixa quando repsMax existe
  repsMax?: number; // faixa "6–10"
  unit?: "s";       // exercícios por tempo (prancha)
  note?: string;    // "aumentar carga", "por perna", etc.
};

export type Exercise = {
  id: string;
  name: string;
  muscleGroup: string;
  workoutType: WorkoutType;
  sets: number;
  repsScheme: RepsScheme[]; // 1 item = normal, 2+ items = biset/drop
  restSeconds: number;
  defaultWeight?: number;
  weightStep?: number;  // incremento em kg, default 2.5
  weightUnit?: string;  // sufixo exibido: "placa" | "total" | "kg/l" | "kg", default "placa"
  gifUrl?: string;      // GIF de execução (fallback quando não há vídeo)
  videoKey?: string;    // nome do MP4 de execução, sem extensão (ver lib/data/media.ts)
};

export type WorkoutMeta = {
  type: WorkoutType;
  label: string;
  title: string;
  accentColor: string;
  imageUrl: string;
};

export const ALL_WORKOUTS: WorkoutType[] = ["1", "2", "3", "4", "5"];

// Maps day of week (0=Sun) to workout type, null = rest
export const WEEKLY_SCHEDULE: Record<number, WorkoutType | null> = {
  0: null,   // Dom
  1: "1",    // Seg
  2: "2",    // Ter
  3: "3",    // Qua
  4: "4",    // Qui
  5: "5",    // Sex
  6: null,   // Sáb
};

const PEXELS = (id: string) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb`;

export const WORKOUT_META: Record<WorkoutType, WorkoutMeta> = {
  "1": {
    type: "1",
    label: "Dia 1",
    title: "Superior",
    accentColor: "#E8A060",
    imageUrl: PEXELS("5327556"),
  },
  "2": {
    type: "2",
    label: "Dia 2",
    title: "Inferior",
    accentColor: "#9080C8",
    imageUrl: PEXELS("18060067"),
  },
  "3": {
    type: "3",
    label: "Dia 3",
    title: "Empurrar",
    accentColor: "#C97070",
    imageUrl: PEXELS("5327556"),
  },
  "4": {
    type: "4",
    label: "Dia 4",
    title: "Puxar",
    accentColor: "#6FA8C9",
    imageUrl: PEXELS("31329758"),
  },
  "5": {
    type: "5",
    label: "Dia 5",
    title: "Pernas",
    accentColor: "#7FB77E",
    imageUrl: PEXELS("18060067"),
  },
};
