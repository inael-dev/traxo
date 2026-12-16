"use client";
import { useRef, useState } from "react";
import { Loader2, Play, RotateCw } from "lucide-react";

type Props = { src: string; poster?: string | null; label: string };

// Vídeo de execução em loop. Mostra a capa na hora, avisa quando está
// carregando e deixa pausar/retomar com um toque. Use com key={src}:
// trocar só o src de um <video> já montado é o que travava no iPhone.
export function ExerciseVideo({ src, poster, label }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"loading" | "playing" | "paused" | "error">("loading");

  function toggle() {
    const video = ref.current;
    if (!video) return;
    if (state === "error") {
      setState("loading");
      video.load();
      video.play().catch(() => setState("paused"));
    } else if (video.paused) {
      video.play().catch(() => setState("paused"));
    } else {
      video.pause();
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={state === "playing" ? `Pausar vídeo: ${label}` : `Reproduzir vídeo: ${label}`}
      className="absolute inset-0 w-full h-full"
    >
      {/* a capa desfocada preenche as laterais; o vídeo aparece inteiro por cima */}
      {poster && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={poster} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover scale-125 blur-2xl opacity-70" />
      )}
      <video
        ref={ref}
        src={src}
        poster={poster ?? undefined}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
        onPlaying={() => setState("playing")}
        onWaiting={() => setState("loading")}
        onPause={() => setState("paused")}
        onError={() => setState("error")}
        className="absolute inset-0 w-full h-full object-contain"
      />

      {state !== "playing" && (
        <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="w-14 h-14 rounded-full bg-black/55 backdrop-blur-sm flex items-center justify-center text-white">
            {state === "loading" && <Loader2 size={24} className="animate-spin" />}
            {state === "paused" && <Play size={24} className="translate-x-0.5" />}
            {state === "error" && <RotateCw size={22} />}
          </span>
        </span>
      )}

      {state === "error" && (
        <span className="absolute inset-x-0 bottom-14 text-center text-xs text-white/80 pointer-events-none">
          Não deu para carregar o vídeo. Toque para tentar de novo.
        </span>
      )}
    </button>
  );
}
