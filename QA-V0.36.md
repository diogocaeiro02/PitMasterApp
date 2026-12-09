# QA V0.36 — Checklist de aceitação

## Desktop
- [ ] Provas → o logótipo à esquerda do seletor de equipa tem tamanho compacto, sem caixa vazia.
- [ ] Provas → cartão → `...` abre o menu de ações e não altera as dimensões do cartão.
- [ ] `Escape` e clique fora fecham o menu.
- [ ] Eliminar prova pede confirmação; Cancelar preserva a prova.
- [ ] Eliminar prova de equipa só está disponível para o responsável e gestores.
- [ ] Perfil → Gestão de equipas abre página própria sem definições de som ou backups.
- [ ] O logótipo não se sobrepõe a campos, botões ou textos na gestão.
- [ ] Criar equipa e adicionar membro continuam funcionais.

## Mobile — iPhone Safari / Android
- [ ] Provas → seletor da equipa não gera overflow horizontal.
- [ ] O menu `...` é acionável por toque e fecha ao tocar fora.
- [ ] Gestão de equipas → nome/logo/membros/formulários têm largura dentro do ecrã.
- [ ] O logótipo fica contido na moldura, sem marca de água por trás dos formulários.
- [ ] Regressar às provas funciona e mantém a equipa selecionada.

## Outras funcionalidades a confirmar
- [ ] Corrida, cockpit e stint HUD não foram alterados.
- [ ] Estratégia e sincronização de provas existentes mantêm os dados.
- [ ] O login por convite continua obrigatório.

## Ambiente
Build Vercel e teste E2E com dois utilizadores ainda necessários. Os testes Node não são substitutos de um teste visual real.
