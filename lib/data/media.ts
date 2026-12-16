import type { Exercise } from "./types";

// MP4s de execução e suas capas ficam em public/videos como `<videoKey>.mp4` / `.jpg`.
// Mesma origem do app: o service worker consegue guardar para uso sem sinal.
const BASE = "/videos";

type WithVideo = Pick<Exercise, "videoKey">;

export function getVideoUrl(exercise: WithVideo): string | null {
  return exercise.videoKey ? `${BASE}/${exercise.videoKey}.mp4` : null;
}

export function getPosterUrl(exercise: WithVideo): string | null {
  return exercise.videoKey ? `${BASE}/${exercise.videoKey}.jpg` : null;
}

export const VIDEO_CACHE = "traxo-videos-v1";
