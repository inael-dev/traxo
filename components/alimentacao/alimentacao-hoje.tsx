"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, Check, ChevronRight } from "lucide-react";
import { BottomNav } from "@/components/bottom-nav";
import { CARDAPIO, REFEICOES } from "@/lib/data/alimentacao";
import type { Refeicao } from "@/lib/data/alimentacao";
import { porcoesDeProteina, refeicaoDaHora, refeicoesQueFaltam } from "@/lib/refeicoes";
import { cn } from "@/lib/utils";
import { AvisoDeErro, ItensDaOpcao, PorcoesChips, Rotulo } from "./partes";
import { dataPorExtenso, useAgora, useRefeicoes } from "./use-refeicoes";
import type { Marcacoes, Opcao } from "./use-refeicoes";

const OBRIGATORIAS = REFEICOES.filter((r) => !r.opcional);
const PROTEINA_TOTAL = porcoesDeProteina(REFEICOES.map((r) => r.id));
const VERDE = "#8fc48e";

export function AlimentacaoHoje() {
  const agora = useAgora();
  const { marcacoes, feitas, estado, marcar, desmarcar } = useRefeicoes();
  const daHora = agora ? refeicaoDaHora(agora.minutos) : null;

  const feitasObrigatorias = OBRIGATORIAS.length - refeicoesQueFaltam(feitas).length;

  return (
    <div className="flex flex-col min-h-screen bg-background pb-24">
      <header className="px-5 pt-12 pb-4">
        <p className="text-muted-foreground text-sm">{agora ? dataPorExtenso(agora.data) : " "}</p>
        <h1 className="text-2xl font-black mt-0.5">Alimentação</h1>
      </header>

      <section className="px-5 mt-1">
        <div className="grid grid-cols-2 gap-5 rounded-[20px] bg-card border border-border px-5 py-[18px]">
          <Progresso rotulo="Refeições" feito={feitasObrigatorias} total={OBRIGATORIAS.length} unidade="" cor={VERDE} />
          <Progresso
            rotulo="Proteína"
            feito={porcoesDeProteina(feitas)}
            total={PROTEINA_TOTAL}
            unidade=" porções"
            cor="var(--primary)"
          />
        </div>
      </section>

      <AvisoDeErro visivel={estado === "erro"} />

      {daHora && (
        <section className="px-5 mt-7">
          <Rotulo>{daHora.amanha ? "Amanhã" : "Agora"}</Rotulo>
          <CartaoDaHora
            key={daHora.refeicao.id}
            refeicao={daHora.refeicao}
            amanha={daHora.amanha}
            marcada={daHora.refeicao.id in marcacoes}
            opcaoMarcada={marcacoes[daHora.refeicao.id] ?? null}
            aoMarcar={(opcao) => marcar(daHora.refeicao.id, opcao)}
            aoDesmarcar={() => desmarcar(daHora.refeicao.id)}
          />
        </section>
      )}

      <section className="px-5 mt-7">
        <Rotulo>Refeições do dia</Rotulo>
        <div className="flex flex-col gap-2.5">
          {REFEICOES.map((r) => (
            <LinhaDaRefeicao
              key={r.id}
              refeicao={r}
              marcacoes={marcacoes}
              agora={!!daHora && !daHora.amanha && daHora.refeicao.id === r.id}
            />
          ))}
        </div>
      </section>

      <section className="px-5 mt-7">
        <Rotulo>Lembretes</Rotulo>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-[16px] bg-card border border-border px-4 py-3.5">
            <p className="text-[13px] text-muted-foreground">Água</p>
            <p className="font-bold">2,5 a 3 litros</p>
          </div>
          <div className="rounded-[16px] bg-card border border-border px-4 py-3.5">
            <p className="text-[13px] text-muted-foreground">Creatina</p>
            <p className="font-bold">3 a 5 g</p>
          </div>
        </div>
        <Link
          href="/alimentacao/equivalentes"
          className="mt-2.5 flex h-14 items-center gap-3 rounded-[16px] bg-card border border-border px-4 active:scale-[0.98] transition-transform"
        >
          <ArrowLeftRight size={20} className="text-primary" />
          <span className="flex-1 text-[15px] font-semibold">Tabela de equivalentes</span>
          <ChevronRight size={18} className="text-muted-foreground" />
        </Link>
      </section>

      <BottomNav />
    </div>
  );
}

function Progresso(p: { rotulo: string; feito: number; total: number; unidade: string; cor: string }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">{p.rotulo}</span>
      <span className="text-[22px] font-black leading-none">
        {p.feito}{" "}
        <span className="text-sm font-medium text-muted-foreground">
          de {p.total}
          {p.unidade}
        </span>
      </span>
      <div className="flex gap-1" aria-hidden>
        {Array.from({ length: p.total }, (_, i) => (
          <span
            key={i}
            className="h-1.5 flex-1 rounded-full bg-accent"
            style={i < p.feito ? { backgroundColor: p.cor } : undefined}
          />
        ))}
      </div>
    </div>
  );
}

function CartaoDaHora(p: {
  refeicao: Refeicao;
  amanha: boolean;
  marcada: boolean;
  opcaoMarcada: Opcao;
  aoMarcar: (opcao: Opcao) => void;
  aoDesmarcar: () => void;
}) {
  const opcoes = CARDAPIO[p.refeicao.id];
  const [escolhida, setEscolhida] = useState<1 | 2>(1);
  const opcao = opcoes.find((o) => o.opcao === (p.opcaoMarcada ?? escolhida)) ?? opcoes[0];
  const nome = p.refeicao.nome.replace(" (opcional)", "");

  return (
    <div className="flex flex-col gap-4 rounded-[20px] bg-card border border-primary/35 p-5">
      <div className="flex items-center justify-between gap-3">
        <Link href={`/alimentacao/${p.refeicao.id}`} className="text-xl font-extrabold">
          {nome}
        </Link>
        <span className="rounded-full bg-primary/15 px-3 py-1 text-[13px] font-semibold text-primary">
          {p.refeicao.janela.inicio}–{p.refeicao.janela.fim}
        </span>
      </div>

      <PorcoesChips porcoes={p.refeicao.porcoes} />

      {opcoes.length > 1 && !p.marcada && (
        <div className="grid grid-cols-2 gap-1 rounded-[14px] bg-accent p-1">
          {opcoes.map((o) => (
            <button
              key={o.opcao}
              type="button"
              aria-pressed={o.opcao === opcao.opcao}
              onClick={() => setEscolhida(o.opcao)}
              className={cn(
                "h-11 rounded-[10px] text-sm font-semibold transition-colors",
                o.opcao === opcao.opcao ? "bg-foreground text-background font-bold" : "text-foreground/70"
              )}
            >
              Opção {o.opcao}
            </button>
          ))}
        </div>
      )}

      <ItensDaOpcao opcao={opcao} />

      {p.marcada ? (
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm font-semibold" style={{ color: VERDE }}>
            <Check size={18} strokeWidth={3} />
            Feito{p.opcaoMarcada ? `, opção ${p.opcaoMarcada}` : ""}
          </span>
          <button type="button" onClick={p.aoDesmarcar} className="h-11 px-3 text-sm text-muted-foreground underline">
            Desmarcar
          </button>
        </div>
      ) : (
        !p.amanha && (
          <button
            type="button"
            onClick={() => p.aoMarcar(opcoes.length > 1 ? opcao.opcao : null)}
            className="flex h-12 items-center justify-center gap-2 rounded-[14px] bg-primary text-[15px] font-bold text-[#141414] active:scale-[0.98] transition-transform"
          >
            <Check size={18} strokeWidth={2.5} />
            Marcar {p.refeicao.curto} como {p.refeicao.id === "ceia" ? "feita" : "feito"}
          </button>
        )
      )}
    </div>
  );
}

function LinhaDaRefeicao(p: { refeicao: Refeicao; marcacoes: Marcacoes; agora: boolean }) {
  const { refeicao: r } = p;
  const marcada = r.id in p.marcacoes;
  const opcao = p.marcacoes[r.id];
  const horario = `${r.janela.inicio}–${r.janela.fim}`;
  const detalhe = marcada
    ? `feito${opcao ? `, opção ${opcao}` : ""}`
    : p.agora
      ? "agora"
      : r.opcional
        ? "opcional"
        : r.id === "lanche"
          ? "pré-treino"
          : null;

  return (
    <Link
      href={`/alimentacao/${r.id}`}
      className={cn(
        "flex h-16 items-center gap-3.5 rounded-[16px] px-4 active:scale-[0.98] transition-transform",
        r.opcional && !marcada ? "border border-dashed border-white/15" : "bg-card border border-border",
        p.agora && !marcada && "border-primary/35"
      )}
    >
      {marcada ? (
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#141414]"
          style={{ backgroundColor: VERDE }}
        >
          <Check size={16} strokeWidth={3} />
        </span>
      ) : p.agora ? (
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-primary">
          <span className="h-2.5 w-2.5 rounded-full bg-primary" />
        </span>
      ) : (
        <span className={cn("h-7 w-7 shrink-0 rounded-full border-2 border-white/25", r.opcional && "border-dashed")} />
      )}
      <span className="flex flex-1 flex-col">
        <span className="text-[15px] font-bold leading-tight">{r.nome.replace(" (opcional)", "")}</span>
        <span className={cn("text-[13px]", p.agora && !marcada ? "text-primary" : "text-muted-foreground")}>
          {horario}
          {detalhe ? ` · ${detalhe}` : ""}
        </span>
      </span>
      <ChevronRight size={18} className="text-muted-foreground" />
    </Link>
  );
}
