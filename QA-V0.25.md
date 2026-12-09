# Checklist de validação V0.25

Marcar apenas depois de testar num navegador real, com os dados da prova ou simulação deliberada.

- [ ] Criar uma corrida sem preencher dados; abrir imediatamente Ao Vivo, sem kart predefinido.
- [ ] Sem timing: não aparecem posições ou limites de stint fictícios.
- [ ] Importar um feed; escolher explicitamente o kart; limpar escolha e voltar a selecionar.
- [ ] Classificação atualiza e tabela identifica corretamente a nossa equipa.
- [ ] Pace Intelligence apresenta `P10/P27` apenas com dados suficientes e nunca como posição oficial.
- [ ] Personalizar: ocultar tabela, reorganizar colunas por drag-and-drop, repor disposição e recarregar página.
- [ ] Abrir Vista avançada: gráficos, rivais e funcionalidades anteriores continuam acessíveis.
- [ ] No mobile 320/390 px: próxima ação, Pace, posição e última volta legíveis, sem scroll horizontal.
- [ ] Mobile Mais opções: registar entrada e saída de box, consultar penalizações e histórico.
- [ ] Alterar regras da sessão A, recarregar e verificar. Selecionar sessão B sem herdar regras.
- [ ] Configurar AM/PRO; confirmar ranking geral e por categoria.
- [ ] Registar penalização pendente e confirmar que a simples passagem pelas boxes não a marca como cumprida.
- [ ] Criar sessões de qualificação e sprint; alternar sem misturar snapshots, pilotos ou pits.
- [ ] Entrar/sair do simulador e confirmar que os dados reais anteriores regressam.
- [ ] Exportar backup completo; importar noutro perfil de navegador de teste; confirmar provas, regras e arquivo.
- [ ] Deixar a sessão longa em live; confirmar que o arquivo abre após fechar e reabrir navegador.
- [ ] Testar às resoluções 320, 390, 768, 1280, 1440 e 3440 px.
- [ ] Executar `npm test` e `npm run build` antes de publicar.

O teste num segundo computador **não** deve esperar sincronização: ainda não existe backend partilhado.
