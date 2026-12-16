"use client";
import { useEffect } from "react";
import { ensureHydrated } from "@/store/gym-store";
import { flush } from "@/lib/sync";

// Roda uma vez por carregamento: restaura o treino salvo no aparelho,
// envia o que ficou pendente e registra o service worker.
export function AppBoot() {
  useEffect(() => {
    ensureHydrated();
    flush();
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
