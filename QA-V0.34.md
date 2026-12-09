# QA V0.34 — Control Tower

## Executado

- `npm test` executado sobre os módulos preservados e sobre os novos testes UX V0.34: PASS.
- TypeScript AST parser sobre todos os `.ts`/`.tsx` da pasta `src/`: sem erros de sintaxe.
- PostCSS parser sobre `src/pitmaster-v034.css`: sem erros de sintaxe.
- Pré-visualização de desktop a 1440 px e mobile a 390 px: sem overflow horizontal (respetivamente 1440 e 390 px de scrollWidth).
- Navegação de viewport validada em 390, 760, 761 e 1440 px: no mobile não se duplica o cockpit desktop; a vista avançada aparece apenas após pedido explícito.
- Identidade da equipa: migração aplicada no Supabase, RLS do bucket privado verificado, sem problemas classificados como críticos no advisor.

## Não executado e necessário antes de produção

- `npm run build`: impossível neste ambiente sem as dependências React/Vite do projeto (tentativa de instalação npm sem sucesso).
- Teste real no navegador da app React com uma conta admin e uma conta piloto, simultaneamente.
- Teste de upload/download de logo privado no Supabase com credenciais reais e em duas contas.
- Teste do cronómetro de stint / pit, alarmes, reconexão Apex/RaceFacer e multi-dispositivo em corrida real.
- Auditoria formal WCAG ou teste de utilizadores.

## Passos recomendados no GitHub/Vercel

1. Fazer backup local na V0.33.
2. Substituir código pelo conteúdo da V0.34, preservando as env vars `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no Vercel.
3. Confirmar `npm ci` se existir lockfile, senão `npm install`, e `npm run build` no ambiente de deployment.
4. Testar modo demonstração separado de Live Timing; testes com admin e piloto; testar um pit simulado.
5. Criar uma equipa e carregar um PNG/JPG/WebP de logo em **Provas → Espaço da equipa**; testar watermark no Perfil.
6. Só utilizar em prova real depois de confirmar timing, alarmes, pit, regulamento específico e recuperação da sessão.

## Notas de compatibilidade

O redesenho modifica a apresentação, mantém módulos anteriores e CSS histórico de compatibilidade, e substitui apenas o antigo cockpit de primeiro plano. Não converte automaticamente provas privadas em provas de equipa nem inventa histórico de pits anteriores à ligação.
