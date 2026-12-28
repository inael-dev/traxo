"use client";
import { useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { BottomNav } from "@/components/bottom-nav";
import {
  COMBINACOES_DE_SALADA,
  EQUIVALENTES,
  GRUPO_IDS,
  ORIENTACAO_VERDURAS,
  ORIENTACOES_DE_USO,
} from "@/lib/data/alimentacao";
import type { GrupoId } from "@/lib/data/alimentacao";
import { cn } from "@/lib/utils";
import { Rotulo } from "./partes";

const NOME_CURTO: Record<GrupoId, string> = {
  carboidrato: "Carboidratos",
  proteina: "Proteínas",
  gordura: "Gorduras",
  fruta: "Frutas",
  verdura: "Verduras",
  legume: "Legumes",
};

// Qual orientação de uso da tabela vale para cada grupo.
const NOTA: Record<GrupoId, string> = {
  carboidrato: ORIENTACOES_DE_USO[0],
  proteina: ORIENTACOES_DE_USO[0],
  gordura: ORIENTACOES_DE_USO[2],
  fruta: ORIENTACOES_DE_USO[1],
  verdura: ORIENTACAO_VERDURAS,
  legume: ORIENTACAO_VERDURAS,
};

export function EquivalentesLista() {
  const [grupo, setGrupo] = useState<GrupoId>("carboidrato");
  const { itens } = EQUIVALENTES[grupo];
  const sugestoes = grupo === "verdura" || grupo === "legume";

  return (
    <div className="flex flex-col min-h-screen bg-background pb-24">
      <div className="px-5 pt-12">
        <Link
          href="/alimentacao"
          aria-label="Voltar para Alimentação"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-card border border-border"
        >
          <ChevronLeft size={20} />
        </Link>
        <header className="mt-4">
          <h1 className="text-[28px] font-black leading-tight">Equivalentes</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {sugestoes
              ? "Sugestões, sem quantidade fixa."
              : "Cada linha vale 1 porção. Troque dentro do mesmo grupo."}
          </p>
        </header>
      </div>

      <div className="mt-[18px] flex flex-wrap gap-2 px-5">
        {GRUPO_IDS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === grupo}
            onClick={() => setGrupo(id)}
            className={cn(
              "h-11 rounded-full border px-4 text-sm font-semibold transition-colors",
              id === grupo ? "border-foreground bg-foreground text-background" : "border-white/10 bg-card text-foreground/80"
            )}
          >
            {NOME_CURTO[id]}
          </button>
        ))}
      </div>

      <ul className="mx-5 mt-[18px] rounded-[20px] bg-card border border-border px-[18px] py-1 divide-y divide-border">
        {itens.map((item) => (
          <li key={item.alimento} className="flex min-h-11 items-center justify-between gap-4 py-2.5 text-[15px] leading-snug">
            <span>{item.alimento}</span>
            {item.quantidade && (
              <span className="max-w-[55%] text-right text-muted-foreground">{item.quantidade}</span>
            )}
          </li>
        ))}
      </ul>

      <p className="mx-5 mt-3.5 text-[13px] leading-relaxed text-muted-foreground">{NOTA[grupo]}</p>

      {sugestoes && (
        <section className="px-5 mt-7">
          <Rotulo>Combinações</Rotulo>
          <ul className="flex flex-col gap-2 rounded-[20px] bg-card border border-border px-5 py-[18px] text-sm leading-relaxed text-foreground/80">
            {COMBINACOES_DE_SALADA.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </section>
      )}

      <BottomNav />
    </div>
  );
}
