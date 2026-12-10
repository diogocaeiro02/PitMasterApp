# Pitmaster V0.40 — QA de Strategy Intelligence

## Testes automatizados realizados

- Simulação sem alterações: `Aplicar` indisponível.
- Proteção do piloto e duração dos stints concluídos, incluindo pit real e piloto atual.
- Cenário com novo stint: comparação de pits e tempo total, estado não aplicável se introduzir regra violada.
- Três ações rápidas que alteram apenas o cenário: pit +30 s, stint -5 min, troca do piloto seguinte.
- Alteração inválida com limite máximo regulamentar mantém aplicação bloqueada.
- Regulamento incompleto aparece como não confirmado.
- Corrida concluída não permite aplicar cenário sem stints futuros.
- Integração visual e parsing sintático TypeScript/TSX.
- `npm test` executa todas as suites históricas e a nova suite V0.40.

## Validar manualmente na Vercel

- [ ] `BETA / 0.40` visível.
- [ ] Ecrã Estratégia sem overflow horizontal a 390px/430px e com scroll correto.
- [ ] Sem ação de simulador é possível consultar o resumo e as regras em falta.
- [ ] Clicar «Simular alterações»: resultado isolado, antes/depois e diferenças visíveis.
- [ ] «Pit futura +30 s» altera apenas a próxima pit futura; não altera nenhuma pit real.
- [ ] «Próximo stint −5 min» não permite editar o piloto atual ou turnos anteriores.
- [ ] «Trocar piloto seguinte» só opera quando existe alternativa.
- [ ] Alterar um campo para violar uma regra: aviso visível, aplicação bloqueada.
- [ ] Corrigir o plano: aplicar exige confirmação e preserva os tempos passados.
- [ ] Receber uma atualização de estratégia de outro utilizador com simulador aberto: surge aviso de cenário desatualizado.
- [ ] Abrir num iPhone Safari e testar viewport, modais e botões.
- [ ] Testar com feed Apex/RaceFacer real antes de usar em corrida oficial.
