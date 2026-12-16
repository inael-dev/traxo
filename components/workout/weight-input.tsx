"use client";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGymStore } from "@/store/gym-store";

type Props = {
  exerciseId: string;
  partIndex: number;
  step?: number;
  unit?: string;
  size?: "md" | "lg";
};

export function WeightInput({ exerciseId, partIndex, step = 2.5, unit = "placa", size = "md" }: Props) {
  const kg = useGymStore((s) => s.weights[exerciseId]?.[partIndex] ?? 0);
  const setWeight = useGymStore((s) => s.setWeight);

  const dec = () => setWeight(exerciseId, partIndex, Math.max(0, +(kg - step).toFixed(2)));
  const inc = () => setWeight(exerciseId, partIndex, +(kg + step).toFixed(2));

  const lg = size === "lg";
  const btn = cn(
    "rounded-full bg-secondary flex items-center justify-center active:bg-accent touch-manipulation shrink-0",
    lg ? "w-14 h-14" : "w-11 h-11"
  );

  return (
    <div className={cn("flex items-center", lg ? "gap-4" : "gap-1.5")}>
      <button type="button" onClick={dec} aria-label={`Diminuir ${step}`} className={btn}>
        <Minus size={lg ? 20 : 16} />
      </button>
      <div className={cn("text-center tabular-nums", lg ? "w-28" : "w-[4.5rem]")}>
        <span className={cn("font-black leading-none", lg ? "text-4xl" : "text-lg", kg === 0 && "text-muted-foreground")}>
          {kg === 0 ? "0" : kg}
        </span>
        <span className={cn("block text-muted-foreground", lg ? "text-xs mt-1" : "text-[10px] mt-0.5")}>
          {unit}
        </span>
      </div>
      <button type="button" onClick={inc} aria-label={`Aumentar ${step}`} className={btn}>
        <Plus size={lg ? 20 : 16} />
      </button>
    </div>
  );
}
