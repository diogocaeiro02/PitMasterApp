# Pitmaster V0.30 — Convites apenas pelo administrador

- Conta do proprietário identificada e autorizada através de `public.pitmaster_admins`, com RLS e sem grants de escrita a utilizadores.
- Ecrãs sem registo público. Magic link não cria utilizadores (`create_user:false`).
- Convites emitidos através da Edge Function `pitmaster-invite-user`, que valida no servidor o JWT e a função de administrador, antes de chamar Auth Admin.
- Perfil mostra administrador ou utilizador convidado, com convites apenas para admin.
- Perfil inclui definição ou alteração de palavra-passe para concluir a entrada por convite.

## Ação obrigatória antes de publicar

No Supabase, em Authentication > Settings > General, desligar **Allow new users to sign up**. NÃO desligar o provider de email nem a possibilidade de login. Ocultar a opção na app não impede inscrições pela API.

## Notas

A Edge Function é implantada diretamente no projeto Supabase. Se aplicares esta versão a outro projeto, implanta `supabase/functions/pitmaster-invite-user/index.ts` e aplica `supabase/003_pitmaster_admin.sql`, atribuindo admin apenas a uma identidade verificada. Nunca colocar uma chave `service_role` ou `sb_secret` em variáveis `VITE_` ou no GitHub.
