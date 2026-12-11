# Validação da Pitmaster V0.43

## Automatização

```bash
npm install
npm test
npm run build
```

`npm test` executa os testes de lógica de todas as gerações conservadas, incluindo a V0.43, e uma auditoria da estrutura de release. Os testes TSX usam a dependência **local** de TypeScript quando está instalada; em execução offline podem recorrer ao compilador global. Há apenas um workflow CI em `.github/workflows/ci.yml` (Node 22).

**Estado desta revisão:** `npm test` passou. O ambiente de preparação não conseguiu instalar bibliotecas devido a `EAI_AGAIN` para `registry.npmjs.org`, pelo que `npm run build` com dependências reais e testes E2E no navegador **não foram confirmados**. Não confundir compilação parcial de sintaxe com build de produção.

## Percursos manuais essenciais

1. Login e logout; seleção de equipa e de provas privadas/partilhadas, verificação de permissões.
2. Confirmar só um separador **Pilotos** no desktop e mobile; alternar entre áreas globais e contexto de prova.
3. Criar uma prova; usar «Qualificação + Endurance» e confirmar que a qualificação aparece antes da endurance; voltar a aplicar e confirmar que não duplica; editar duração/kart sem alterar a sessão em curso.
4. Copiar regras de uma prova anterior guardada neste dispositivo e confirmar que não são copiados stints, voltas ou resultados. Reordenar fases; ativar explicitamente outra sessão e confirmar que o feed é revalidado; voltar à anterior e verificar o histórico preservado.
5. Configurar pilotos e regras, iniciar e concluir um stint, confirmar entrada/saída da pit manual e evitar duplicações após reconexão.
6. Cortar/restabelecer o Live Timing; observar indicadores de dado antigo e proximidade indisponível sem voltas comparáveis.
7. Testar plano e comparação da Estratégia sem alterar stints já concluídos; validar alertas de stint regulamentar.
8. Confirmar que as estatísticas só atribuem stints a contas identificadas, sem duplicar provas entre cloud e dispositivo.
9. Carregar foto e logo no Safari iOS, confirmar fallback de formatos e tratamento de erros de upload.
10. Consultar contas e convites como administrador; confirmar que um utilizador sem papel administrador não acede ao diretório. Validar o limite de emails e o estado de convites pendentes.
11. Confirmar que os alertas operacionais indicam feed antigo, penalizações e limite de stint sem aparecerem como decisões oficiais.
12. Exportar backup, restaurar numa prova de teste, confirmar separação entre sessões.

### Tamanhos e acessibilidade

Verificar 320–360, 375–430, 768–850, 1024–1280 e 1440+ px. Testar orientação retrato/paisagem, teclado aberto, scroll horizontal, área fixa do stint, menus, modais e redução de movimento. Confirmar que informações urgentes permanecem acessíveis sem operador dedicado.

**Atenção:** não usar a aplicação como referência única de tempo ou penalizações oficiais numa prova real sem validação do feed e do regulamento aplicável.
