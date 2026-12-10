# Pitmaster V0.41 — correção de compilação Vercel

Erro reportado no deployment `627b45c`:
`src/StrategyPanel.tsx(92,9): error TS6133: 'baseline' is declared but its value is never read.`

## Correção
Foi removida a declaração não utilizada `const baseline = strategy` de `src/StrategyPanel.tsx`.
As chamadas `compareStrategyImpact({baseline:strategy,...})` **não foram alteradas**.
Nenhuma migração Supabase é necessária. Dados das provas e configurações permanecem inalterados.

## Testes
- `npm test` executado com sucesso em Node.js 22.
- `npm run build`: não executado com sucesso no ambiente de preparação porque o registo npm não estava acessível (DNS EAI_AGAIN). Confirmar no GitHub Actions / Vercel após o commit.

## Aplicação
Opção simples: substituir apenas `src/StrategyPanel.tsx` no repositório, mantendo os restantes ficheiros.
Alternativa: substituir o repositório com o conteúdo integral deste ZIP, sem substituir o `.env` nem fazer alterações na base de dados.

Em ambos os casos, esperar os checks de GitHub Actions e Vercel: não considerar a atualização publicada até o build concluir.
