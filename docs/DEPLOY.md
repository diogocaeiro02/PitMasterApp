# Instalação, Supabase e Vercel — Pitmaster V0.46

## Antes de atualizar

1. Exporta um backup das provas e guarda-o fora do navegador.
2. Não apagues `localStorage`, IndexedDB, contas ou tabelas para corrigir erros de build.
3. Confirma a origem da versão que vais publicar e mantém uma cópia da versão anterior.
4. Executa `npm install`, `npm test` e **`npm run build`** antes de publicar quando possível.

## Variáveis de ambiente

Em `.env.local` (local) e Vercel → Settings → Environment Variables (Production/Preview):

```env
VITE_SUPABASE_URL=https://TEU_PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=COLOCA_AQUI_A_CHAVE_PUBLISHABLE
```

A chave indicada é a **publicável/anon**, nunca `service_role`, `sb_secret_*`, uma password da BD ou token pessoal. As variáveis com prefixo `VITE_` são incorporadas no JavaScript público. O ficheiro `.env.local` está excluído do Git.

## Supabase

- O acesso requer uma conta válida; convites de novos utilizadores são geridos pela administração da aplicação.
- A V0.43 acrescentou `supabase/functions/pitmaster-admin-directory/index.ts`, que já foi publicada no projeto Supabase utilizado nesta aplicação. Para outros projetos, publica esta função como `pitmaster-admin-directory` com verificação de JWT ativa e credencial `SUPABASE_SERVICE_ROLE_KEY` exclusivamente no servidor. A função valida ainda o papel administrador na tabela `pitmaster_admins`. Não coloques esta chave no frontend.
- **SMTP próprio ainda não configurado:** o serviço de emails integrado tem limites muito baixos e pode bloquear convites após poucos envios. A aplicação apresenta o erro mas não contorna estes limites. Configura um fornecedor SMTP nas definições de Authentication do Supabase para maior capacidade; nunca partilhes passwords SMTP no código.
- Define em Authentication → URL Configuration o Site URL do deployment e os Redirect URLs autorizados (inclui `http://localhost:5173` para desenvolvimento).
- O diretório `supabase/` contém scripts SQL históricos ordenados e `email-templates/invite.html`. **No projeto existente, já foram aplicadas as migrações correspondentes; não voltes a executá-las por rotina.** Para um projeto novo, revê cada script, permissões e dependências antes de aplicar por ordem.
- Mantém as políticas de Row Level Security nas tabelas e no Storage. Não concedas acesso de escrita indiscriminado ao papel `anon`.
- Provas privadas guardadas localmente não passam automaticamente para a cloud. A partilha entre membros de equipa tem regras de acesso diferentes das salas antigas.

- **A V0.45 exige as novas colunas e funções de equipas**: `supabase/008_pitmaster_team_operations.sql` foi aplicada ao projeto Supabase atual. Noutro projeto, esta migração deve existir antes de publicar o frontend V0.45. Os RPCs validam os cargos e a auditoria tem RLS.

## GitHub e Vercel

- Copia o **conteúdo** do ZIP para a raiz do repositório, mantendo `.git`; remove os documentos e previews antigos do repositório para não ficarem ficheiros obsoletos. Nunca copies `node_modules/`, `.env.local`, `dist/` ou `.vercel/`.
- O projeto tem **um único workflow**, `.github/workflows/ci.yml`, que executa instalação, testes e build em Node 22.
- Framework: Vite; comando de build: `npm run build`; diretório de saída: `dist`; os rewrites SPA estão em `vercel.json`.
- Depois do push, confirma o status `Ready` na Vercel e vê os **Build Logs** caso falhe. Um `npm test` bem-sucedido não substitui `tsc -b && vite build`.
- Um erro `TS6133` significa variável não utilizada e bloqueia o build, devido a `noUnusedLocals` e `noUnusedParameters`.
- Este pacote não inclui `package-lock.json` porque não foi possível resolvê-lo no ambiente offline. A instalação com `npm install` pode atualizar dependências dentro dos intervalos do `package.json`; de futuro é preferível gerar e versionar o lockfile com acesso ao npm e passar a `npm ci`.

## Verificação após deployment

Inicia sessão; abre Provas, Equipa e Pilotos; testa o novo seletor pessoal/equipas; na gestão de equipas testa as alcunhas, cargos (inclusive rejeições), transferência de responsável e remoção, sem apagar utilizadores de teste sem autorização; no Perfil de administrador testa «Contas e convites»; cria uma prova de teste; em Preparar → Sessões cria uma Qualificação e uma Endurance, altera duração/kart sem mudar a sessão ativa; testa ativação explícita; confirma a disponibilidade do Live Timing e de uma prova partilhada; faz um backup. Revisa as permissões e os dados em dois dispositivos antes de usar em corrida real.

## V0.46

Atualização apenas de frontend/Parser: **não existem alterações de schema nem RPCs novas**. A migração 008 da V0.45 já foi aplicada no projeto atual; não a correr novamente.
