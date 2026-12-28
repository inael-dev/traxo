// Plano alimentar e tabela de equivalentes feitos pela nutricionista (dez/2026).
// Os valores são cópia do plano: não ajustar quantidades nem acrescentar alimentos aqui.

export type RefeicaoId = "cafe" | "almoco" | "lanche" | "jantar" | "ceia";

export type Porcoes = {
  carboidrato: number;
  proteina: number;
  gordura: number;
  fruta: number;
  verduras_legumes: number;
};

export type Refeicao = {
  id: RefeicaoId;
  nome: string;
  curto: string; // como aparece em "Faltam hoje: ..."
  janela: { inicio: string; fim: string }; // "HH:MM", horário de Fortaleza
  porcoes: Porcoes | null; // a ceia não tem porções definidas
  opcional: boolean;
};

export type OpcaoCardapio = {
  opcao: 1 | 2;
  titulo?: string;
  itens: string[];
  preparo?: string;
  variacao?: string;
};

export const REFEICOES: Refeicao[] = [
  {
    id: "cafe", nome: "Café da manhã", curto: "café da manhã",
    janela: { inicio: "07:30", fim: "10:00" },
    porcoes: { carboidrato: 2, proteina: 1, gordura: 2, fruta: 1, verduras_legumes: 0 },
    opcional: false,
  },
  {
    id: "almoco", nome: "Almoço", curto: "almoço",
    janela: { inicio: "12:00", fim: "13:00" },
    porcoes: { carboidrato: 3, proteina: 2, gordura: 0.5, fruta: 0, verduras_legumes: 2 },
    opcional: false,
  },
  {
    id: "lanche", nome: "Lanche da tarde", curto: "lanche",
    janela: { inicio: "15:00", fim: "16:00" },
    porcoes: { carboidrato: 1, proteina: 1, gordura: 0, fruta: 1, verduras_legumes: 0 },
    opcional: false,
  },
  {
    id: "jantar", nome: "Jantar", curto: "jantar",
    janela: { inicio: "19:00", fim: "21:00" },
    porcoes: { carboidrato: 1.5, proteina: 2, gordura: 1, fruta: 0, verduras_legumes: 1 },
    opcional: false,
  },
  {
    id: "ceia", nome: "Ceia (opcional)", curto: "ceia",
    janela: { inicio: "21:30", fim: "22:30" },
    porcoes: null,
    opcional: true,
  },
];

export const REFEICAO_IDS = REFEICOES.map((r) => r.id);

export function ehRefeicaoId(v: unknown): v is RefeicaoId {
  return typeof v === "string" && (REFEICAO_IDS as string[]).includes(v);
}

export function getRefeicao(id: RefeicaoId): Refeicao {
  return REFEICOES.find((r) => r.id === id)!;
}

// Opção 2 não tem ceia: o lanche vai no jantar.
export const CARDAPIO: Record<RefeicaoId, OpcaoCardapio[]> = {
  cafe: [
    {
      opcao: 1,
      itens: [
        "2 ovos inteiros + 1 clara, mexidos ou cozidos",
        "Pão integral ou francês, 50 g",
        "Leite 200 ml, ou 20 g de whey na banana",
        "1 banana média (100 g) ou uma porção de fruta",
        "Café sem açúcar, se desejar",
      ],
    },
    {
      opcao: 2,
      itens: [
        "Pão francês, 1 unidade (cerca de 50 g)",
        "2 ovos inteiros",
        "Queijo coalho ou muçarela 30 g",
        "Mamão 150 g",
        "Café, se desejar",
      ],
    },
  ],
  almoco: [
    {
      opcao: 1,
      itens: [
        "Arroz cozido 200 g",
        "Feijão cozido 150 g",
        "Frango grelhado ou desfiado 120 g",
        "Salada de alface e legumes",
        "Azeite 5 g, se desejar",
      ],
    },
    {
      opcao: 2,
      itens: [
        "Arroz cozido 180 g",
        "Feijão cozido 150 g",
        "Carne bovina magra grelhada ou cozida 120 g",
        "Porção generosa de salada",
        "Azeite 5 g, se desejar",
      ],
      variacao: "Troca para a carne: 120 g de frango, tilápia grelhada ou frango desfiado.",
    },
  ],
  lanche: [
    {
      opcao: 1,
      itens: [
        "Iogurte natural 170 g",
        "Granola 25 g",
        "1 banana média",
        "Whey protein 30 g, misturado ao iogurte ou batido com água",
      ],
    },
    {
      opcao: 2,
      itens: ["Leite 200 ml", "Whey protein 20 g", "1 banana média", "Aveia 15 g"],
      preparo: "Tudo batido.",
      variacao: "Alternativa ao leite: iogurte natural 170 g. Alternativa à aveia: granola 25 g.",
    },
  ],
  jantar: [
    {
      opcao: 1,
      itens: [
        "Macarrão cozido 150 g",
        "Carne moída magra 100 g",
        "Queijo coalho 20 g",
        "Molho de tomate 60 g",
        "Legumes (80–100 g) ou salada à vontade",
      ],
      variacao:
        "Sanduíche com pão (60 g), frango desfiado (120 g), queijo coalho (20 g), alface e cenoura.",
    },
    {
      opcao: 2,
      titulo: "Sanduíche",
      itens: [
        "Pão francês, 1 unidade",
        "Frango desfiado 100 g",
        "Porção de salada",
        "Requeijão light 30 g ou uma fatia de 30 g de queijo coalho",
        "Suco de fruta 300 ml",
      ],
      variacao: "Troca: 100–120 g de carne bovina magra no lugar do frango.",
    },
  ],
  ceia: [
    {
      opcao: 1,
      itens: ["Uma porção de fruta", "150 ml de leite ou 25 g de leite em pó", "Aveia 15 g"],
      preparo: "Batido ou com a fruta picada.",
    },
  ],
};

// ─── Orientações gerais ───────────────────────────────────────────────────────

export const ORIENTACAO = {
  poucoOleo: "Pouco óleo, azeite ou manteiga nas preparações grelhadas.",
  preTreino:
    "Treino à noite: o lanche da tarde é o pré-treino, de preferência 1h30 a 2h antes. Treino de manhã: puxar esse lanche para cerca de 1h30 antes da academia.",
  agua: "Água: 2,5 a 3 litros por dia, ajustando por sede, clima e suor.",
  creatina: "Creatina: 3 a 5 g por dia.",
  fibras: "Aumentar frutas, legumes e verduras aos poucos; fibras junto com hidratação.",
  semJejum:
    "Não ficar longos períodos sem comer; o jantar sempre com proteína, nunca só pão com suco.",
  ceia: "Ceia: usar se houver fome, intervalo longo entre o jantar e o sono, ou treino pesado.",
  refluxo:
    "Refluxo ou azia: observar a tolerância ao café e evitar refeições muito volumosas ou deitar logo depois de comer.",
} as const;

export const ORIENTACOES_GERAIS: string[] = [
  ORIENTACAO.poucoOleo,
  ORIENTACAO.preTreino,
  ORIENTACAO.agua,
  ORIENTACAO.creatina,
  ORIENTACAO.fibras,
  ORIENTACAO.semJejum,
  ORIENTACAO.refluxo,
];

// Só o que vale para cada refeição. Água e creatina são do dia e vão no resumo.
export const ORIENTACOES_POR_REFEICAO: Record<RefeicaoId, string[]> = {
  cafe: [ORIENTACAO.fibras, ORIENTACAO.refluxo],
  almoco: [ORIENTACAO.poucoOleo, ORIENTACAO.fibras],
  lanche: [ORIENTACAO.preTreino],
  jantar: [ORIENTACAO.semJejum, ORIENTACAO.poucoOleo, ORIENTACAO.refluxo],
  ceia: [ORIENTACAO.ceia],
};

export const LEMBRETES_DO_DIA: string[] = ["Água: 2,5 a 3 litros.", "Creatina: 3 a 5 g."];

// ─── Tabela de equivalentes (1 porção de cada) ────────────────────────────────

export type GrupoId = "carboidrato" | "proteina" | "gordura" | "fruta" | "verdura" | "legume";

// Verduras e legumes são sugestões, sem quantidade por porção.
export type Equivalente = { alimento: string; quantidade: string | null };

const eq = (alimento: string, quantidade: string): Equivalente => ({ alimento, quantidade });
const sugestoes = (lista: string[]): Equivalente[] =>
  lista.map((alimento) => ({ alimento, quantidade: null }));

export const EQUIVALENTES: Record<GrupoId, { nome: string; itens: Equivalente[] }> = {
  carboidrato: {
    nome: "Carboidratos",
    itens: [
      eq("Arroz branco cozido", "100 g"),
      eq("Arroz integral cozido", "100 g"),
      eq("Macarrão cozido", "100 g"),
      eq("Batata inglesa cozida", "150 g"),
      eq("Batata-doce cozida", "130 g"),
      eq("Mandioca cozida", "100 g"),
      eq("Inhame cozido", "120 g"),
      eq("Cuscuz de milho cozido", "100 g"),
      eq("Goma de tapioca hidratada", "40 g"),
      eq("Pão francês", "50 g (1 unidade pequena)"),
      eq("Pão de forma", "2 fatias (50–55 g)"),
      eq("Aveia em flocos", "40 g"),
      eq("Farinha de mandioca", "35 g"),
      eq("Milho verde cozido", "130 g"),
      eq("Biscoito de arroz", "30–35 g"),
      eq("Leite em pó", "25 g"),
      eq("Leite integral", "200 ml"),
      eq("Feijão (vários tipos)", "150 g"),
    ],
  },
  proteina: {
    nome: "Proteínas",
    itens: [
      eq("Peito de frango grelhado ou cozido", "60–70 g"),
      eq("Frango desfiado cozido", "60–70 g"),
      eq("Patinho bovino grelhado", "60–70 g"),
      eq("Carne moída magra cozida", "60–70 g"),
      eq("Coxão mole grelhado", "60–70 g"),
      eq("Peixe branco grelhado", "90–100 g"),
      eq("Atum em água (drenado)", "80–90 g"),
      eq("Sardinha", "90–100 g"),
      eq("Claras de ovos", "cerca de 6 unidades"),
      eq("Whey protein", "a quantidade que forneça 20 g de proteína (conferir rótulo)"),
    ],
  },
  gordura: {
    nome: "Gorduras",
    itens: [
      eq("Azeite de oliva", "10 g (cerca de 1 colher de sopa rasa)"),
      eq("Óleo de soja", "10 g"),
      eq("Óleo de girassol", "10 g"),
      eq("Manteiga", "12 g"),
      eq("Margarina", "12 g"),
      eq("Abacate", "60–70 g"),
      eq("Gema de ovo", "1 unidade"),
      eq("Amêndoas", "18–20 g"),
      eq("Castanha-de-caju", "18–20 g"),
      eq("Castanha-do-pará", "2 unidades médias"),
      eq("Amendoim", "18–20 g"),
      eq("Pasta de amendoim", "15–18 g"),
      eq("Queijo coalho", "30 g"),
      eq("Queijo muçarela", "30 g"),
      eq("Requeijão light", "30 g"),
      eq("Creme de ricota light", "40 g"),
    ],
  },
  fruta: {
    nome: "Frutas",
    itens: [
      eq("Banana", "120 g (1 média/grande)"),
      eq("Maçã", "180 g"),
      eq("Manga", "160–180 g"),
      eq("Mamão formosa", "250–280 g"),
      eq("Mamão papaia", "300 g"),
      eq("Laranja", "250–280 g"),
      eq("Melão", "300–350 g"),
      eq("Melancia", "350–400 g"),
      eq("Abacaxi", "220–250 g"),
      eq("Uva", "150–170 g"),
      eq("Pera", "170–190 g"),
      eq("Goiaba", "180–200 g"),
      eq("Caqui", "150–170 g"),
      eq("Kiwi", "250–280 g"),
      eq("Morango", "350–400 g"),
    ],
  },
  verdura: {
    nome: "Verduras e folhas (sugestões)",
    itens: sugestoes([
      "Alface", "Rúcula", "Espinafre", "Agrião", "Acelga", "Chicória", "Repolho", "Escarola",
      "Cheiro-verde",
    ]),
  },
  legume: {
    nome: "Legumes e hortaliças (sugestões)",
    itens: sugestoes([
      "Brócolis", "Couve-flor", "Cenoura", "Abobrinha", "Chuchu", "Vagem", "Pepino", "Beterraba",
      "Abóbora", "Berinjela", "Pimentão", "Tomate", "Quiabo", "Maxixe",
    ]),
  },
};

export const GRUPO_IDS = Object.keys(EQUIVALENTES) as GrupoId[];

export function ehGrupoId(v: unknown): v is GrupoId {
  return typeof v === "string" && (GRUPO_IDS as string[]).includes(v);
}

// ─── Complementos da tabela de equivalentes ───────────────────────────────────

export const COMBINACOES_DE_SALADA: string[] = [
  "Alface, tomate e cenoura.",
  "Vinagrete de pepino e tomate.",
  "Alface, beterraba e cenoura.",
  "Abobrinha e cenoura refogadas com alho, cebola e tomate.",
  "Brócolis, couve-flor e cenoura cozidos.",
  "Couve refogada com alho.",
  "Abóbora e abobrinha assadas.",
  "Berinjela refogada com tomate.",
];

export const ORIENTACAO_VERDURAS =
  "Variar as verduras e os legumes ao longo da semana, alternando preparações cruas, cozidas, refogadas e assadas. Preferir temperos naturais, como alho, limão, ervas e cheiro-verde.";

export const ORIENTACOES_DE_USO: string[] = [
  "Pesos de arroz, feijão, macarrão, carnes, tubérculos e preparações são depois do cozimento, salvo indicação diferente.",
  "Prefira frutas inteiras aos sucos, sempre que possível, para preservar fibras e favorecer a saciedade.",
  "Preparações grelhadas e refogadas devem usar o mínimo de gordura possível.",
];
