import { notFound } from "next/navigation";
import { RefeicaoDetalhe } from "@/components/alimentacao/refeicao-detalhe";
import { REFEICAO_IDS, ehRefeicaoId } from "@/lib/data/alimentacao";

type Props = { params: Promise<{ refeicao: string }> };

export default async function RefeicaoPage({ params }: Props) {
  const { refeicao } = await params;
  if (!ehRefeicaoId(refeicao)) notFound();
  return <RefeicaoDetalhe id={refeicao} />;
}

export function generateStaticParams() {
  return REFEICAO_IDS.map((refeicao) => ({ refeicao }));
}
