import type { ReactNode } from "react";
import type { OpcaoCardapio, Porcoes } from "@/lib/data/alimentacao";
import { textoPorcao } from "@/lib/refeicoes";

const GRUPOS: { chave: keyof Porcoes; nome: string }[] = [
  { chave: "carboidrato", nome: "carboidrato" },
  { chave: "proteina", nome: "proteína" },
  { chave: "gordura", nome: "gordura" },
  { chave: "fruta", nome: "fruta" },
  { chave: "verduras_legumes", nome: "verduras e legumes" },
];

export function PorcoesChips({ porcoes }: { porcoes: Porcoes | null }) {
  if (!porcoes) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {GRUPOS.filter((g) => porcoes[g.chave] > 0).map((g) => (
        <li key={g.chave} className="rounded-full bg-accent px-3 py-1 text-[13px] text-foreground/80">
          <b className="text-foreground">{textoPorcao(porcoes[g.chave])}</b> {g.nome}
        </li>
      ))}
    </ul>
  );
}

export function Rotulo({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest mb-3">{children}</h2>
  );
}

/** Itens, preparo e variação de uma opção do cardápio. */
export function ItensDaOpcao({ opcao }: { opcao: OpcaoCardapio }) {
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-2 text-[15px] leading-snug">
        {opcao.itens.map((item) => (
          <li key={item} className="flex gap-2.5">
            <span aria-hidden className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-primary" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
      {opcao.preparo && <p className="text-sm text-muted-foreground">{opcao.preparo}</p>}
      {opcao.variacao && (
        <div className="rounded-[14px] bg-secondary px-3.5 py-3">
          <p className="text-[11px] font-bold uppercase tracking-widest text-primary">Variação</p>
          <p className="mt-1 text-sm leading-relaxed text-foreground/80">{opcao.variacao}</p>
        </div>
      )}
    </div>
  );
}

export function AvisoDeErro({ visivel }: { visivel: boolean }) {
  if (!visivel) return null;
  return (
    <p role="status" className="mx-5 mt-3 rounded-[14px] border border-destructive/40 px-4 py-3 text-sm text-foreground/80">
      Não consegui falar com o servidor. As marcações podem não estar em dia.
    </p>
  );
}
