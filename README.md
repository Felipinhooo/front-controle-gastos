# Bolso em Dia — Front-end

Interface do **Bolso em Dia**, um controle de gastos pessoais. É uma página única (SPA) feita com **HTML, CSS e JavaScript**, sem frameworks, que conversa com a API do repositório `api-controle-gastos`.

A página tem três partes:

- **Resumo do mês:** um cartão por categoria com o gasto, o limite e uma barra que muda de cor (ok, atenção, estourado). As setas ‹ › trocam o mês visto no resumo e na lista de despesas.
- **Categorias:** formulário para cadastrar e tabela com botão para remover.
- **Despesas:** formulário para lançar e cartões com as despesas do mês visto, agrupados por dia, com botão para remover.

## Rotas da API usadas

| Ação | Rota |
|------|------|
| Abrir a página, trocar de mês ou atualizar os dados | `GET /categorias`, `GET /despesas?mes=&ano=`, `GET /resumo?mes=&ano=` |
| Adicionar categoria | `POST /categoria` |
| Remover categoria (×) | `DELETE /categoria` |
| Adicionar despesa | `POST /despesa` |
| Remover despesa (×) | `DELETE /despesa` |

## Como executar

1. Deixe a API rodando em `http://127.0.0.1:5000` (veja o README do `api-controle-gastos`).
2. Clone este repositório:
   ```
   git clone https://github.com/SEU-USUARIO/front-controle-gastos.git
   ```
3. Abra o arquivo **`index.html`** no navegador (duplo clique). Não é preciso instalar nada.
