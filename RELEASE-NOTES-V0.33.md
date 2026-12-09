# Pitmaster V0.33 — Perfil e dashboard estável

## Melhorias

- Definições gerais agrupadas em **Perfil de utilizador → Definições da aplicação**: ativar/desativar som (preferência persistida localmente), testar o sinal sonoro, iniciar a organização dos cartões, repor disposição e gerir backup/restauro completo ou exportação da prova atual.
- O botão de definições no cabeçalho passa a ser explicitamente **Ligação ao Live Timing**, mantendo apenas os controlos de cronometragem da prova. Regras, pilotos e estratégia continuam nas páginas da prova.
- O ecrã da corrida deixa de mostrar a barra de organização por defeito; surge apenas enquanto o modo de organização está ativo. Ao clicar em «Organizar cartões» no perfil, a aplicação abre a corrida, fecha o perfil e mostra o modo de organização.
- Os cartões «À tua frente» e «Atrás de ti» têm uma altura estável com e sem passagens comparáveis, e o espaço do indicador de ritmo é sempre reservado com um estado vazio discreto.
- O painel «Quem está à tua volta» não é substituído por um bloco compacto quando ainda não existe proximidade. Os números usam algarismos tabulares e os nomes longos são truncados para evitar alterações de geometria do dashboard.

## Notas

- Não há mudanças de esquema ou permissões do Supabase nesta atualização.
- As provas e o Live Timing permanecem como na V0.32; não ocorre migração de dados da conta.
- Os testes de lógica incluídos podem correr com `npm test`. Para validar o bundle React/Vite, instalar dependências e executar `npm run build` no ambiente de deployment.
