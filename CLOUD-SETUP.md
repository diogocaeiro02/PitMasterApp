# Pitmaster V0.27 — Ligar o Supabase Free

A cloud é opcional. Sem credenciais a aplicação continua a funcionar localmente. **Não substituas a versão publicada antes de executar os testes locais.** Faz um backup no Pitmaster antes de ativar a partilha.

## 1. Criar o projeto

1. Abre https://supabase.com/dashboard e cria uma conta/projeto no plano **Free**.
2. Escolhe uma região europeia, por exemplo uma das disponibilizadas perto de Portugal. Guarda a palavra-passe da base de dados em local seguro.
3. Espera que o projeto fique ativo. Não partilhes a password da base de dados, chaves `service_role`, `sb_secret_*` ou o teu token pessoal.

## 2. Criar as tabelas com segurança

Abre **SQL Editor > New query** e executa, por inteiro, o ficheiro `supabase/001_pitmaster_rooms.sql` deste ZIP.

O script cria tabelas para salas, membros, estado por sessão e operações. Ativa RLS, limita as leituras a membros da sala e obriga as escritas a passar por uma função SQL que verifica a versão anterior. Se houver alterações concorrentes, devolve um conflito em vez de sobrescrever silenciosamente.

**Não desligues o RLS.** Não publiques tabelas operacionais com permissões de escrita diretas para `anon` ou `authenticated`.

## 3. Configurar a autenticação

Em **Authentication > URL Configuration**:

- **Site URL:** o endereço da app na Vercel, por exemplo `https://pitmaster-app.vercel.app` (usa o teu domínio real).
- **Redirect URLs:** acrescenta exatamente o mesmo domínio e, para testes locais, `http://localhost:5173`.

Em **Authentication > Providers > Email**, mantém o login por email ativo. O Pitmaster V0.28 aceita login/registro por email e palavra-passe e mantém link mágico/código numérico quando permitido. A confirmação de email é recomendada. Verifica o endereço do remetente e as quotas do envio de emails do plano Free.

## 4. Configurar a app

Em **Project Settings > API Keys**, copia a chave **publishable** (começa por `sb_publishable_`) ou a antiga **anon**. Em **Project Settings > Data API** (ou **Settings > API**, conforme a interface), copia o Project URL `https://...supabase.co`.

Cria o ficheiro `.env.local` na raiz do Pitmaster:

```env
VITE_SUPABASE_URL=https://TEU_PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_A_TUA_CHAVE
```

A variável chama-se `...ANON_KEY` por compatibilidade, mas aceita a chave publicável atual. **Nunca uses `service_role`, `sb_secret_...` ou passwords da base de dados nesta aplicação ou em variáveis `VITE_`.** Tudo o que começa por `VITE_` é incorporado no bundle público do navegador.

No projeto Vercel, em **Settings > Environment Variables**, adiciona as mesmas variáveis a Production/Preview conforme necessário e faz novo deployment. O `.env.local` nunca deve ir para o GitHub (`.gitignore` já o exclui).

## 5. Teste com dois dispositivos

1. No PC A, inicia o Pitmaster, abre a prova e a sessão e faz backup local.
2. No cabeçalho, abre **Sincronização** e inicia sessão por email.
3. Carrega em **Criar sala desta sessão** e, se a sala estiver vazia, em **Publicar estado local**.
4. Copia o **convite completo**. Trata-o como palavra-passe de acesso à sala: permite que outro utilizador com conta entre e edite os dados.
5. No PC B, abre o Pitmaster, cria/abre uma prova e uma sessão locais, entra com outra conta e cola o convite em **Entrar na sala**. Escolhe **Receber dados**.
6. No PC A altera, por exemplo, um nome de piloto. No PC B observa a atualização. A sincronização nesta fase consulta o servidor a cada 2,5 s: não utiliza WebSockets.
7. Faz uma alteração em simultâneo nos dois computadores. Um conflito deve travar a publicação automática e exigir ação manual; não pode haver perda silenciosa dos dados.
8. Recarrega a página no mesmo separador. A associação à sala é recuperada da `sessionStorage` (durante a vida da sessão do navegador). Para entrar noutro navegador ou depois de terminar a sessão, utiliza novamente o convite.

## O que já funciona na versão candidata

- Autenticação por email, criação/junção de salas privadas com RLS, convite, leitura/gravação partilhada com controlo de versões e indicação de conflitos.
- Pilotos, stints, pits, estratégia, regras, classes, penalizações e kart escolhido, para a sessão selecionada.
- Recuperação do convite em `sessionStorage` durante a sessão do separador; retoma após recarregar e tentativa automática de reconexão quando falha a rede.
- Funcionamento local independente do Supabase. Dados do simulador e dados históricos de demonstração ficam fora da sincronização.

## Ainda não está pronto

- Sincronização do Live Timing, arquivo completo de telemetria, filas de alterações offline, permissões só de leitura, revogação de convites, fusão automática de alterações e acesso a todas as sessões da prova através de um único convite.
- **Testes reais de autenticação, SQL e colaboração** num projeto Supabase, que não podem ser executados sem uma conta/projeto associado.
- **Build Vite completo** neste ambiente, porque o registo npm está inacessível (EAI_AGAIN).

A V0.27 é uma versão de integração para testes, **não um sistema oficialmente fiável para decisões de prova**. Usa sempre os tempos e penalizações oficiais como fonte de verdade e conserva backup antes de substituir dados locais.

## Verificações técnicas

```bash
npm install
npm test
npm run build
npm run dev
```

Se qualquer comando falhar, não publiques a atualização até resolver o erro.

Documentação oficial: https://supabase.com/docs/guides/auth/quickstarts/react e https://supabase.com/docs/guides/database/postgres/row-level-security

## Conta V0.28

Abre **Sincronização → Criar conta**. Depois de confirmar o email, abre **Entrar** com a palavra-passe. Se já tinhas uma conta criada por link mágico, podes continuar a entrar por esse método. Não coloques passwords no GitHub.
