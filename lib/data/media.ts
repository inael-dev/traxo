import type { Exercise } from "./types";

// MP4s de execução ficam no R2 como `<videoKey>.mp4`.
const R2_BASE = process.env.NEXT_PUBLIC_R2_BASE_URL ?? "";

export function getVideoUrl(exercise: Pick<Exercise, "videoKey">): string | null {
  if (!R2_BASE || R2_BASE.includes("PLACEHOLDER")) return null;
  if (!exercise.videoKey) return null;
  return `${R2_BASE}/${exercise.videoKey}.mp4`;
}
