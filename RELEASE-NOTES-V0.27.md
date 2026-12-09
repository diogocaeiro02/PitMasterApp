# Pitmaster V0.27 — Cloud Connection

**Objetivo:** preparar a ligação ao Supabase Free, mantendo a versão local funcional.

## Alterações entregues

- Recuperação automática, após recarregar o separador, da associação entre prova/sessão local e sala cloud previamente ligada.
- Não sincronizar estados simulados ou demonstrações históricas.
- Esperar pela aplicação local de um snapshot recebido antes de voltar a publicar alterações, evitando que um estado antigo seja enviado logo após um pull.
- Repetir tentativas de consulta após perda temporária de rede, sem descartar alterações locais.
- Estado da cloud com hora da última confirmação e descrição honesta do intervalo de 2,5 s.
- Rejeição no frontend de chaves de acesso secretas (`sb_secret_*` e JWT `service_role`).
- Criar a sala com o nome legível da prova em vez de apenas um identificador interno.
- Testes de contrato REST, convites, segurança básica de configuração e controlo de versões.
- Instruções completas para SQL, Auth, Vercel e ensaio com dois dispositivos.

## Já existia na V0.26 e foi preservado

- `supabase/001_pitmaster_rooms.sql` com RLS, membros, salas e escrita com controlo de versões.
- Autenticação por email, convite de sala, envio/receção de estado operacional.
- Bloqueio de sobrescritas silenciosas quando são detetadas alterações concorrentes.
- Modo local quando a cloud não está configurada.

## Limitações

- A troca de dados é feita por consultas a cada 2,5 s, **não por WebSockets**.
- O convite atual dá acesso de edição a quem entrar com uma conta; ainda não existem gestão de membros ou revogação de convite.
- Os dados detalhados de Live Timing e arquivo IndexedDB não são partilhados.
- A sincronização exige consentimento inicial para publicar/receber e um convite por sessão.
- Ainda não existem testes end-to-end reais em Supabase nem build React/Vite certificado neste ambiente.

Não usar como sistema único de registo durante uma corrida até completar os testes em dois dispositivos.
