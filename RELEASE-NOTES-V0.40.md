# Pitmaster V0.40 — Strategy Intelligence

## Objetivo

Acompanhar a corrida e ajudar a equipa a avaliar **consequências** de alterar uma estratégia, sem apresentar simulações como factos reais nem alterar o plano ativo sem autorização.

## O que mudou

1. **Strategy Intelligence em Estratégia:** painel de comparação entre plano ativo e simulação, com duração total projetada, tempo previsto em boxes, número de pits, distribuição por piloto, próximo piloto e desvios à duração configurada. O modelo usa os tempos dos stints e pits realmente registados quando existem e assinala os restantes como estimativas.
2. **Simulações rápidas:** durante a simulação é possível acrescentar 30 segundos à próxima pit planeada, reduzir o próximo stint editável em 5 minutos ou experimentar o piloto seguinte. Estas alterações **não executam pits** nem ficam guardadas automaticamente.
3. **Proteção do histórico:** a validação nunca permite que o rascunho reescreva pilotos e tempos de stints concluídos nem o stint em curso. Ao iniciar o modo de simulação, a app guarda uma referência ao estado ativo; se o estado ativo mudar entretanto, o cenário passa a estar desatualizado e deixa de poder ser aplicado.
4. **Risco explícito:** o comparador identifica novas violações do regulamento e não permite aplicar um cenário com novos erros de validação. Destaca alertas preexistentes e regras não definidas, em vez de declarar sucesso baseado em dados incompletos.
5. **Preview e confirmação:** aplicar alterações ao plano futuro exige clique explícito e confirmação. Regras em falta originam aviso antes da aplicação. Ao descartar, nada muda no plano ativo.
6. **Mobile:** painéis compactos e responsivos; sem deslocação horizontal no resumo de pilotos.

## Limitações importantes

- A duração é uma **projeção condicionada** pelo tempo planeado, pelas horas efetivamente registadas e pelo número/duração das pits. Não prevê tráfego, classificações futuras, incidentes, penalizações nem ganhos de posição.
- O modelo não sabe automaticamente se um piloto está disponível ou fatigado, nem substitui verificações regulamentares externas.
- Quando o plano ativo já contém irregularidades reais, o comparador mantém os alertas. Não os apaga nem altera o histórico para obter uma validação verde.
- Se outra pessoa alterar a estratégia enquanto uma simulação está aberta, é necessário iniciar nova simulação para evitar sobrescrever edições remotas.
- Este release não acrescenta nenhuma migração SQL e não altera as políticas Supabase.
- Otimização avançada de armazenamento continua adiada, conforme pedido.

## Atualização

1. Fazer backup de todas as provas antes de atualizar.
2. Substituir os ficheiros do repositório pelos deste ZIP; confirmar na Vercel um deploy `Ready` com `BETA / 0.40`.
3. Testar **Estratégia → Simular alterações**, introduzir uma alteração inválida, verificar alerta e bloqueio, corrigir, confirmar, e regressar à corrida.
4. Testar um pit antecipado com dados simulados e verificar que o histórico fica bloqueado.

## Validação executada

- `npm test` — todas as suites passaram no ambiente de execução, incluindo `test-v040.mjs`.
- Parsing sintático TypeScript/TSX — passou para os ficheiros alterados.
- Build completo `npm run build` **não validado**: o `npm install` falhou por falta de acesso DNS ao registo npm (`EAI_AGAIN`).
- Testes reais em Vercel, Live Timing e Safari mobile — pendentes.
