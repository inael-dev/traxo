# Integração com o Muse

O Muse (assistente no WhatsApp) consulta e lança treino e alimentação no Traxo por HTTP.
Todas as rotas ficam em `/api/integracoes/muse/` e respondem JSON com `Cache-Control: no-store`.

## Variáveis de ambiente

| Variável | Uso |
|---|---|
| `MUSE_API_KEY_SHA256` | SHA-256 em hex (64 caracteres) da chave que o Muse manda em `X-Muse-Key`. Só o hash fica no servidor. |
| `MUSE_OPERADORES` | Telefones que podem usar, só dígitos com DDI, separados por vírgula. Ex.: `5585999990000,5585988880000`. |
| `INAEL_USER_ID` | Já existe. UUID do usuário dono dos dados. |

Faltando qualquer uma das três (ou com formato inválido), a integração fica desligada e todas as rotas respondem 404.

## Gerar a chave e o hash

```sh
CHAVE=$(openssl rand -hex 32)
printf '%s' "$CHAVE" | shasum -a 256
```

- A chave (`$CHAVE`) vai só para o cadastro do Muse.
- O hash (os 64 caracteres antes do ` -`) vai para `MUSE_API_KEY_SHA256` na Vercel.
- Não guardar a chave em arquivo do repositório.

## Antes de ligar

1. Aplicar a migration da tabela `refeicoes_feitas`: `npm run db:migrate`.
2. Conferir se a biblioteca de exercícios do banco está em dia: `npm run db:sync-exercises` (só mostra) e `npm run db:sync-exercises -- --go` (grava). Sem isso, lançar série de um exercício novo responde 400 "Exercício ainda não está no banco."
3. Cadastrar as três variáveis na Vercel e publicar.

## Autenticação

Toda chamada leva dois cabeçalhos:

| Cabeçalho | Valor |
|---|---|
| `X-Muse-Key` | a chave |
| `X-Muse-Operador` | telefone de quem está falando com o Muse, com DDI |

| Situação | Resposta |
|---|---|
| Integração desligada | 404 `{ "error": "Não encontrado." }` |
| Chave errada, vazia ou com mais de 256 caracteres | 401 `{ "error": "Chave inválida." }` |
| Telefone fora de `MUSE_OPERADORES` | 403 `{ "error": "Este número não tem acesso." }` |
| Corpo maior que 4096 bytes | 413 |
| Corpo que não é objeto JSON, campo extra ou valor inválido | 400, com a mensagem em `error` |
| Banco fora do ar | 503 |

Datas e horários são sempre de Fortaleza (UTC−3).

## Rotas

Nos exemplos:

```sh
BASE=https://SEU-DOMINIO/api/integracoes/muse
CHAVE=...           # a chave gerada acima
TEL=5585999990000   # um telefone de MUSE_OPERADORES
```

### `GET ping`

Testa chave e operador. Não lê o banco.

```sh
curl -s "$BASE/ping" -H "X-Muse-Key: $CHAVE" -H "X-Muse-Operador: $TEL"
```

```json
{ "ok": true, "sistema": "traxo", "versao": "1" }
```

### `GET treino/hoje`

Treino do dia, com a última carga e quantas séries já foram feitas hoje. `?dia=1..5` pede um treino específico.

```sh
curl -s "$BASE/treino/hoje" -H "X-Muse-Key: $CHAVE" -H "X-Muse-Operador: $TEL"
curl -s "$BASE/treino/hoje?dia=3" -H "X-Muse-Key: $CHAVE" -H "X-Muse-Operador: $TEL"
```

```json
{
  "data": "2026-12-28",
  "descanso": false,
  "treino": { "tipo": "1", "titulo": "Superior" },
  "exercicios": [
    {
      "id": "d1-supino-reto", "nome": "Supino reto com barra", "grupo": "Peitoral",
      "series": 4, "reps": "6–10", "descanso_s": 90, "nota": null,
      "ultima_carga": 40, "unidade": "total", "series_feitas_hoje": 0
    }
  ]
}
```

Em dia de descanso (sábado e domingo): `{ "data": "...", "descanso": true, "treino": null, "exercicios": [] }`.
Na prancha, `reps` vem como `"30–60 s"`.

### `POST treino/series`

Lança séries de um exercício. Usa a sessão de hoje do mesmo treino que ainda esteja aberta, ou cria uma. Atualiza a carga do exercício com a da última série enviada.

```sh
curl -s -X POST "$BASE/treino/series" \
  -H "X-Muse-Key: $CHAVE" -H "X-Muse-Operador: $TEL" -H "Content-Type: application/json" \
  -d '{"exercicio_id":"d1-supino-reto","series":[{"carga":40,"reps":8},{"carga":40,"reps":8},{"carga":40,"reps":7},{"carga":40,"reps":6}]}'
```

```json
{
  "ok": true,
  "sessao_id": "…",
  "series_ids": ["…", "…", "…", "…"],
  "resumo": "Supino reto com barra: 4 séries lançadas (40 kg × 8, 8, 7, 6)."
}
```

- Só os campos `exercicio_id` e `series`; em cada série, só `carga` e `reps`. Qualquer outro campo é 400.
- `series`: de 1 a 10 itens. `carga`: de 0 a 500. `reps`: inteiro de 1 a 100; na prancha é o tempo em segundos, até 600.
- `exercicio_id` vem do `id` devolvido em `treino/hoje`. Se não existir: 400 "Exercício não encontrado."
- Guardar `series_ids` para poder desfazer.

### `POST treino/series/desfazer`

Apaga séries lançadas (1 a 10 ids). Só apaga séries de sessões do próprio usuário. Não desfaz a carga salva do exercício.

```sh
curl -s -X POST "$BASE/treino/series/desfazer" \
  -H "X-Muse-Key: $CHAVE" -H "X-Muse-Operador: $TEL" -H "Content-Type: application/json" \
  -d '{"series_ids":["00000000-0000-4000-8000-000000000000"]}'
```

```json
{ "ok": true, "apagadas": 1 }
```

### `GET alimentacao/agora`

O que comer na refeição da hora. `?refeicao=cafe|almoco|lanche|jantar|ceia` pede uma refeição específica.

Sem o parâmetro: a refeição com a janela aberta; fora de janela, a próxima do dia; depois das 22:30, o café da manhã, com `"amanha": true`.

```sh
curl -s "$BASE/alimentacao/agora" -H "X-Muse-Key: $CHAVE" -H "X-Muse-Operador: $TEL"
curl -s "$BASE/alimentacao/agora?refeicao=jantar" -H "X-Muse-Key: $CHAVE" -H "X-Muse-Operador: $TEL"
```

```json
{
  "refeicao": {
    "id": "almoco", "nome": "Almoço", "janela": "12:00–13:00",
    "porcoes": { "carboidrato": 3, "proteina": 2, "gordura": 0.5, "fruta": 0, "verduras_legumes": 2 }
  },
  "amanha": false,
  "opcoes": [
    { "opcao": 1, "itens": ["Arroz cozido 200 g", "Feijão cozido 150 g", "Frango grelhado ou desfiado 120 g", "Salada de alface e legumes", "Azeite 5 g, se desejar"] },
    { "opcao": 2, "itens": ["Arroz cozido 180 g", "…"], "variacao": "Troca para a carne: 120 g de frango, tilápia grelhada ou frango desfiado." }
  ],
  "ja_feita": false,
  "orientacoes": ["Pouco óleo, azeite ou manteiga nas preparações grelhadas.", "…"]
}
```

- Uma opção pode trazer também `titulo`, `preparo` e `variacao`.
- A ceia só tem a opção 1 e `porcoes` vem `null`.
- `ja_feita` vem `null` se não deu para consultar as marcações no banco; o cardápio vem do mesmo jeito.

### `GET alimentacao/equivalentes`

Tabela de trocas de um grupo. `?grupo=carboidrato|proteina|gordura|fruta|verdura|legume`, obrigatório.

```sh
curl -s "$BASE/alimentacao/equivalentes?grupo=proteina" -H "X-Muse-Key: $CHAVE" -H "X-Muse-Operador: $TEL"
```

```json
{
  "grupo": "proteina",
  "nome": "Proteínas",
  "porcao_de": "1 porção",
  "itens": [
    { "alimento": "Peito de frango grelhado ou cozido", "quantidade": "60–70 g" },
    { "alimento": "Peixe branco grelhado", "quantidade": "90–100 g" }
  ]
}
```

Em `verdura` e `legume` a lista é de sugestões: `porcao_de` e `quantidade` vêm `null`.

### `POST alimentacao/refeicoes`

Marca uma refeição como feita. Marcar de novo a mesma refeição no mesmo dia substitui a marcação.

```sh
curl -s -X POST "$BASE/alimentacao/refeicoes" \
  -H "X-Muse-Key: $CHAVE" -H "X-Muse-Operador: $TEL" -H "Content-Type: application/json" \
  -d '{"refeicao":"almoco","opcao":2,"observacao":"troquei arroz por cuscuz"}'
```

```json
{ "ok": true, "resumo": "Almoço marcado. Faltam hoje: lanche, jantar." }
```

- `refeicao`: obrigatório. `opcao`: 1, 2 ou ausente. `observacao`: até 300 caracteres.
- `data` (`AAAA-MM-DD`): opcional, só hoje ou ontem. Sem ela, vale hoje.

### `DELETE alimentacao/refeicoes`

Remove a marcação. `?refeicao=` obrigatório; `&data=AAAA-MM-DD` opcional (hoje).

```sh
curl -s -X DELETE "$BASE/alimentacao/refeicoes?refeicao=almoco" -H "X-Muse-Key: $CHAVE" -H "X-Muse-Operador: $TEL"
```

```json
{ "ok": true }
```

### `GET resumo/hoje`

Treino, refeições e lembretes do dia.

```sh
curl -s "$BASE/resumo/hoje" -H "X-Muse-Key: $CHAVE" -H "X-Muse-Operador: $TEL"
```

```json
{
  "data": "2026-12-28",
  "treino": { "tipo": "1", "titulo": "Superior", "series_planejadas": 20, "series_feitas": 8, "concluido": false },
  "refeicoes": { "feitas": ["cafe", "almoco"], "faltam": ["lanche", "jantar"], "ceia_opcional": true },
  "porcoes_proteina": { "feitas": 3, "total": 6 },
  "lembretes": ["Água: 2,5 a 3 litros.", "Creatina: 3 a 5 g."]
}
```

- Em dia de descanso, `treino` é `null`.
- `concluido`: a sessão de hoje foi concluída no app, ou as séries feitas já alcançaram as planejadas.
- `ceia_opcional`: `true` enquanto a ceia não foi marcada.

## Frase no WhatsApp → rota

| Frase | Rota |
|---|---|
| "qual o treino de hoje?" | `GET treino/hoje` |
| "me mostra o treino 3" / "como é o treino de pernas?" | `GET treino/hoje?dia=3` (1 Superior, 2 Inferior, 3 Empurrar, 4 Puxar, 5 Pernas) |
| "quanto eu peguei no supino da última vez?" | `GET treino/hoje` (campo `ultima_carga`; usar `?dia=` se o exercício for de outro dia) |
| "fiz 4 séries de supino com 40 kg: 8, 8, 7 e 6" | `POST treino/series` |
| "fiz a prancha, 45 segundos, 3 vezes" | `POST treino/series` (`carga` 0, `reps` 45) |
| "apaga esse último lançamento" / "errei, desfaz" | `POST treino/series/desfazer` com os `series_ids` da resposta anterior |
| "o que eu como agora?" | `GET alimentacao/agora` |
| "o que é o jantar?" / "o que tem na ceia?" | `GET alimentacao/agora?refeicao=jantar` |
| "posso trocar o arroz por quê?" | `GET alimentacao/equivalentes?grupo=carboidrato` |
| "o que entra no lugar do frango?" | `GET alimentacao/equivalentes?grupo=proteina` |
| "que fruta posso comer?" / "quanto de mamão é uma porção?" | `GET alimentacao/equivalentes?grupo=fruta` |
| "almocei" / "almocei a opção 2, troquei arroz por cuscuz" | `POST alimentacao/refeicoes` |
| "esqueci de marcar o jantar de ontem" | `POST alimentacao/refeicoes` com `data` de ontem |
| "desmarca o almoço" | `DELETE alimentacao/refeicoes?refeicao=almoco` |
| "como está meu dia?" / "o que falta hoje?" | `GET resumo/hoje` |
| "o Traxo está no ar?" | `GET ping` |
