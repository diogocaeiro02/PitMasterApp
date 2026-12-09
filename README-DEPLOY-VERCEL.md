> Para ativar a sincronização Supabase na V0.27, consulta `CLOUD-SETUP.md`.

# Pitmaster V0.25 — GitHub e Vercel

## Antes de publicar

Na pasta extraída, que contém `package.json`:

```bash
npm install
npm test
npm run build
npm run dev
```

Verifica no navegador a criação de prova sem campos, seleção explícita do kart, fases, Race Control desktop, mobile, simulador e backup. A V0.25 não foi certificada com build/QA visual no ambiente de criação porque o npm não estava acessível.

## Atualizar o repositório existente

Copia **o conteúdo** da pasta do ZIP para a raiz do teu repositório, mantendo `.git`. Apaga ficheiros antigos da aplicação que não existem nesta versão, especialmente CSS antigo, mas nunca apagues `.git`.

A `.gitignore` exclui `node_modules/`, `dist/` e `.env*`. Se `node_modules` ainda estiver a ser seguido pelo Git, retira-o do índice:

```bash
git rm -r --cached node_modules
```

Ignora o erro deste comando se a pasta não estiver a ser seguida. Depois:

```bash
git add -A
git commit -m "Pitmaster V0.25 - UX Reset"
git push origin main
```

## Vercel

Framework **Vite**; build `npm run build`; output `dist`; root `./`. Confirma a branch `main` e verifica o resultado do deployment.

## Notas

Esta versão não precisa de chaves de Supabase porque **não implementa sincronização cloud**. Não publiques credenciais de Apex ou RaceFacer. O GitHub Actions existente executa testes e build, mas convém executar também um teste real num telemóvel e computador antes de usar em pista.

## V0.26 — verificação e cloud opcional

Executa `npm install && npm test && npm run build` antes de publicar. O workflow `.github/workflows/check.yml` faz os mesmos testes quando o projeto é enviado para `main`.

A sincronização cloud só fica ativa se configurares as variáveis públicas de frontend `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` na Vercel e executares o SQL incluído em `supabase/001_pitmaster_rooms.sql`. Ver `CLOUD-SETUP.md`. Nunca incluas chaves `service_role` no repositório, no browser ou nas variáveis `VITE_`.
