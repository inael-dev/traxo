"use client";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { ehRefeicaoId } from "@/lib/data/alimentacao";
import type { RefeicaoId } from "@/lib/data/alimentacao";
import { agoraFortaleza } from "@/lib/muse/tempo";

export type Opcao = 1 | 2 | null;
export type Marcacoes = Partial<Record<RefeicaoId, Opcao>>;
type Estado = "carregando" | "ok" | "erro";

/** Refeições marcadas hoje, com marcar e desmarcar. Guarda no servidor; sem rede, avisa e desfaz. */
export function useRefeicoes() {
  const [marcacoes, setMarcacoes] = useState<Marcacoes>({});
  const [estado, setEstado] = useState<Estado>("carregando");

  useEffect(() => {
    let vivo = true;
    fetch("/api/refeicoes", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("falha"))))
      .then((d: { feitas?: { refeicao: string; opcao: number | null }[] }) => {
        if (!vivo) return;
        const mapa: Marcacoes = {};
        for (const f of d.feitas ?? []) {
          if (ehRefeicaoId(f.refeicao)) mapa[f.refeicao] = f.opcao === 1 || f.opcao === 2 ? f.opcao : null;
        }
        setMarcacoes(mapa);
        setEstado("ok");
      })
      .catch(() => {
        if (vivo) setEstado("erro");
      });
    return () => {
      vivo = false;
    };
  }, []);

  const marcar = useCallback(async (refeicao: RefeicaoId, opcao: Opcao) => {
    let anterior: Marcacoes = {};
    setMarcacoes((m) => {
      anterior = m;
      return { ...m, [refeicao]: opcao };
    });
    try {
      const r = await fetch("/api/refeicoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(opcao ? { refeicao, opcao } : { refeicao }),
      });
      if (!r.ok) throw new Error("falha");
      setEstado("ok");
    } catch {
      setMarcacoes(anterior);
      setEstado("erro");
    }
  }, []);

  const desmarcar = useCallback(async (refeicao: RefeicaoId) => {
    let anterior: Marcacoes = {};
    setMarcacoes((m) => {
      anterior = m;
      const resto = { ...m };
      delete resto[refeicao];
      return resto;
    });
    try {
      const r = await fetch(`/api/refeicoes?refeicao=${refeicao}`, { method: "DELETE" });
      if (!r.ok) throw new Error("falha");
      setEstado("ok");
    } catch {
      setMarcacoes(anterior);
      setEstado("erro");
    }
  }, []);

  const feitas = (Object.keys(marcacoes) as RefeicaoId[]).filter((id) => id in marcacoes);
  return { marcacoes, feitas, estado, marcar, desmarcar };
}

// ─── Hora de Fortaleza, atualizada a cada meio minuto ─────────────────────────

const assinar = (avisar: () => void) => {
  const id = setInterval(avisar, 30_000);
  return () => clearInterval(id);
};
const instantaneo = () => {
  const a = agoraFortaleza();
  return `${a.data}|${a.minutos}`;
};
const noServidor = () => null;

/** null até montar no aparelho (a página é gerada no build, em outro horário). */
export function useAgora(): { data: string; minutos: number } | null {
  const s = useSyncExternalStore(assinar, instantaneo, noServidor);
  if (!s) return null;
  const [data, minutos] = s.split("|");
  return { data, minutos: Number(minutos) };
}

const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

/** "2026-12-28" → "Seg, 28 Dez" */
export function dataPorExtenso(data: string): string {
  const d = new Date(`${data}T00:00:00Z`);
  return `${DIAS[d.getUTCDay()]}, ${d.getUTCDate()} ${MESES[d.getUTCMonth()]}`;
}
