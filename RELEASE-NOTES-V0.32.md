# Pitmaster V0.32 — Equipas e provas partilhadas

## Nova funcionalidade

- **Equipa ativa** na página Provas. A opção «As minhas provas privadas» preserva tudo o que já existia no dispositivo.
- Qualquer conta autenticada pode criar uma equipa. O criador torna-se **responsável**.
- Responsáveis e gestores podem acrescentar **utilizadores que já têm uma conta Pitmaster**, através do email. O convite da conta continua reservado ao administrador global e é independente da associação à equipa.
- Papéis: **responsável/gestor** (criar, atualizar e eliminar provas partilhadas) e **piloto/leitor** (consultar dados).
- As provas criadas dentro da equipa passam a estar numa tabela Supabase e aparecem nas contas dos membros automaticamente, após atualização periódica (12 segundos) ou ao clicar «Atualizar».
- Os dados operacionais da prova ativa (sessões, regulamento, pilotos, estratégia, stints, pit stops e penalizações) são sincronizados por consulta periódica (3,5 s). A concorrência utiliza um campo `version` para rejeitar escritas obsoletas; o utilizador tem de escolher receber os dados em caso de conflito.
- Os tempos cronometrados e o feed Live Timing continuam a depender do conector da pista em cada dispositivo. A sincronização de equipas não distribui as mensagens de Live Timing.
- **Provas privadas antigas não são movidas automaticamente**, nem são apagadas. O backup local pré-atualização continua recomendado.

## Base de dados

- `public.pitmaster_teams`, `public.pitmaster_team_members`, `public.pitmaster_team_races`.
- Regras RLS por equipa e privilégios separados. `anon` não tem acesso às tabelas.
- Helpers de autorização no schema não exposto `private`.
- A migração aplicada no projeto está documentada em `supabase/005_pitmaster_teams.sql`.

## Limitações e QA

- A aplicação ainda não usa WebSockets para sincronizar a estratégia.
- Se duas pessoas editarem simultaneamente, a sincronização é suspensa para evitar a substituição silenciosa. Fazer backup local antes de decidir receber os dados remotos.
- Atualmente, piloto/leitor só pode publicar alterações se for promovido a gestor; o backend rejeita escrita e eliminação sem esse papel. Alguns controlos de edição locais ainda aparecem para leitores e precisam de mais QA de UX.
- O envio de convites globais por email continua dependente da configuração do SMTP do projeto Supabase.
- Testes automatizados Node passaram. O build integral Vite/React e o teste real com duas contas e dois dispositivos devem ser validados num deployment Preview da Vercel antes de promover a Production.
