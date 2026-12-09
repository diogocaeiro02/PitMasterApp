# Pitmaster V0.31 — Provas, Convites e Usernames de Piloto

## Novidades
- Eliminar qualquer prova em **Provas** através de botão separado, com confirmação clara. Se eliminares a última, é criada uma prova vazia para manter o arranque da app; a prova eliminada e o seu arquivo local são removidos deste dispositivo. A ação não elimina salas remotas do Supabase.
- Perfil do utilizador: **First Name**, **Surname** e username gerado no servidor em formato `D.CAEIRO`; em colisões o servidor acrescenta um número. O username é apresentado no cabeçalho e no perfil.
- Convites admin: agora introduz-se **nome, apelido e email** do piloto; os dados são transmitidos através da função protegida do Supabase ao convite e usados no primeiro perfil do convidado.
- Email de convite Pitmaster em HTML compatível com os clientes de email, em `supabase/email-templates/invite.html`. Contém `{{ .ConfirmationURL }}` e `{{ .Data.first_name }}`.

## Configuração do email no Supabase
1. Abre `https://supabase.com/dashboard/project/plihgbgpqjstbrjjopvh/auth/templates` ou **Authentication → Emails → Templates**.
2. Escolhe **Invite user**.
3. Assunto sugerido: `🏁 O teu lugar no Pitmaster está reservado`.
4. Substitui o conteúdo HTML pelo ficheiro `supabase/email-templates/invite.html` e guarda.
5. Envia um convite de teste pelo perfil de administrador. O template só muda depois de guardares no dashboard do Supabase.

**Atenção:** `{{ .ConfirmationURL }}` é obrigatório. Não o substituas pelo endereço fixo da aplicação, porque é o link de verificação do convite.

## Supabase
- Campos novos em `public.pitmaster_profiles`: `first_name`, `last_name`, `pilot_username`.
- Trigger `public.pitmaster_assign_username()`; `pilot_username` único.
- Perfil de administrador inicial confirmado com `Diogo`, `Caeiro`, `D.CAEIRO`.
- Edge Function `pitmaster-invite-user` agora aceita `first_name` e `last_name` e continua a conferir o papel de admin no servidor.

## Antes de publicar
Exporta backup de prova importante; instala esta V0.31 no repositório, confirma o deployment na Vercel. Nas definições do Supabase **Allow new users to sign up** deve continuar desativado. Testa o envio e aceitação de um convite com uma segunda conta. Em desenvolvimento, todos os dados de prova continuam locais por navegador/conta; eliminar uma prova não é uma eliminação distribuída do conteúdo das salas cloud.
