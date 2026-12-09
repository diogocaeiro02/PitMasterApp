# QA V0.26

## Verificações automáticas realizadas

- `npm test`: aprovado (inclui nova bateria `test:architecture`).
- Tipos de domínio e lógica: `tsc --noEmit` aprovado com compilação isolada.
- Frontend TSX: análise sintática realizada; verificação adicional com declarações de tipos de teste (não substitui React/Vite reais).
- `npm run build`: bloqueado porque as dependências React, Vite e respetivos tipos não estão instaladas neste ambiente. `npm install --offline` falha porque não estão em cache.

## Casos manuais obrigatórios antes de utilizar numa corrida

1. Nova prova sem informação: entrar em Ao Vivo sem configurar nada.
2. Confirmar que não é selecionado automaticamente nenhum kart ou equipa.
3. Criar uma sessão qualificação, outra sprint, outra endurance; verificar navegação e regras independentes após recarregar.
4. Inscrever AM/PRO; confirmar ranking geral e ranking da categoria.
5. Simular penalização de 30 segundos pendente no kart A; confirmar que a projeção a incorpora como hipótese.
6. Marcar a penalização cumprida: confirmar que o efeito não é aplicado de novo.
7. Introduzir penalização `next-pit`: confirmar que não é automaticamente cumprida ou somada.
8. Forçar desligar a ligação Apex; confirmar banner de indisponibilidade, reconexão e atualizações após nova mensagem.
9. Verificar seleção explícita do kart e indicador `P10/P27` no telemóvel.
10. Verificar o histórico arquivado e exportar o backup antes de apagar uma prova.
11. Criar dois utilizadores Supabase, convidar o segundo para a sessão e sincronizar uma mudança de piloto.
12. Fazer alterações simultâneas contraditórias em dois PCs: a app deve indicar conflito sem substituir dados.
13. Desligar a Internet durante uma corrida: a cloud deve sinalizar pausa/erro, sem declarar dados antigos como LIVE.
14. Verificar ecrãs 320, 390, 768, 1280, 1440 e 3440 px para overflow e áreas clicáveis.
15. Testar saída do simulador e confirmar que os dados reais anteriores continuam intactos.

Não usar a cloud como fonte única de verdade sem validar todos os pontos 11–13 num projeto Supabase real.
