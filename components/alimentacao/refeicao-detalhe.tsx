"use client";
import Link from "next/link";
import { Check, ChevronLeft } from "lucide-react";
import { CARDAPIO, ORIENTACOES_POR_REFEICAO, getRefeicao } from "@/lib/data/alimentacao";
import type { RefeicaoId } from "@/lib/data/alimentacao";
import { AvisoDeErro, ItensDaOpcao, PorcoesChips, Rotulo } from "./partes";
import { useRefeicoes } from "./use-refeicoes";

const VERDE = "#8fc48e";

export function RefeicaoDetalhe({ id }: { id: RefeicaoId }) {
  const refeicao = getRefeicao(id);
  const opcoes = CARDAPIO[id];
  const orientacoes = ORIENTACOES_POR_REFEICAO[id];
  const { marcacoes, estado, marcar, desmarcar } = useRefeicoes();
  const marcada = id in marcacoes;
  const opcaoMarcada = marcacoes[id] ?? null;
  const nome = refeicao.nome.replace(" (opcional)", "");
  const feito = id === "ceia" ? "feita" : "feito";

  const situacao =
    estado === "carregando"
      ? " "
      : marcada
        ? `${feito} hoje${opcaoMarcada ? `, opção ${opcaoMarcada}` : ""}`
        : refeicao.opcional
          ? "opcional"
          : "ainda não marcado";

  return (
    <div className="flex flex-col min-h-screen bg-background px-5 pt-12 pb-10">
      <Link
        href="/alimentacao"
        aria-label="Voltar para Alimentação"
        className="flex h-11 w-11 items-center justify-center rounded-full bg-card border border-border"
      >
        <ChevronLeft size={20} />
      </Link>

      <header className="mt-4">
        <h1 className="text-[28px] font-black leading-tight">{nome}</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          {refeicao.janela.inicio}–{refeicao.janela.fim} · {situacao}
        </p>
      </header>

      <div className="mt-4">
        <PorcoesChips porcoes={refeicao.porcoes} />
      </div>

      <div className="-mx-5">
        <AvisoDeErro visivel={estado === "erro"} />
      </div>

      <div className="mt-6 flex flex-col gap-3">
        {opcoes.map((o) => {
          const esta = marcada && (opcaoMarcada === o.opcao || opcoes.length === 1);
          return (
            <section key={o.opcao} className="flex flex-col gap-3.5 rounded-[20px] bg-card border border-border p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-[17px] font-extrabold">{opcoes.length > 1 ? `Opção ${o.opcao}` : "Cardápio"}</h2>
                {o.titulo && <span className="text-xs font-semibold text-muted-foreground">{o.titulo}</span>}
              </div>
              <ItensDaOpcao opcao={o} />
              {esta ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-sm font-semibold" style={{ color: VERDE }}>
                    <Check size={18} strokeWidth={3} />
                    {id === "ceia" ? "Feita" : "Feito"} hoje
                  </span>
                  <button
                    type="button"
                    onClick={() => desmarcar(id)}
                    className="h-11 px-3 text-sm text-muted-foreground underline"
                  >
                    Desmarcar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => marcar(id, opcoes.length > 1 ? o.opcao : null)}
                  className={
                    marcada
                      ? "h-12 rounded-[14px] border border-border text-[15px] font-semibold text-foreground/80 active:scale-[0.98] transition-transform"
                      : "h-12 rounded-[14px] bg-primary text-[15px] font-bold text-[#141414] active:scale-[0.98] transition-transform"
                  }
                >
                  {opcoes.length > 1 ? (marcada ? `Trocar para a opção ${o.opcao}` : `Fiz a opção ${o.opcao}`) : `Marcar como ${feito}`}
                </button>
              )}
            </section>
          );
        })}
      </div>

      {orientacoes.length > 0 && (
        <section className="mt-7">
          <Rotulo>Orientações da nutri</Rotulo>
          <div className="flex flex-col gap-3 rounded-[20px] bg-card border border-border px-5 py-[18px] text-sm leading-relaxed text-foreground/80">
            {orientacoes.map((o) => (
              <p key={o}>{o}</p>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
