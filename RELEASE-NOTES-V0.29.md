# Pitmaster V0.29 — Accounts & Race Clarity

## O que mudou

- **Autenticação obrigatória antes do dashboard:** email + password, registo com confirmação de email e link/código por email. Valida o utilizador no Supabase, não apenas os tokens locais.
- **Perfil de utilizador:** nome público e email, edição do nome e botão para terminar sessão. A tabela `public.pitmaster_profiles` foi aplicada ao projeto Supabase Pitmaster (RLS por utilizador).
- **Isolamento de dados locais:** as provas e preferências locais da V0.28 passam a ser separadas por conta neste navegador. O primeiro utilizador autenticado pode recuperar os dados existentes. Os arquivos IndexedDB também passam para uma área por conta.
- **Tempos de volta:** melhor volta da corrida, melhor volta da equipa, melhor volta do stint atual e última volta do stint atual, em desktop e mobile. Os tempos do stint só aparecem se houver início de stint registado e voltas reais no histórico.
- **Mobile:** cabeçalho com uma única fila e navegação fixa inferior. Ferramentas abre num painel próprio com scroll interno; mantém operações de pit, Race Control e vista técnica.
- **UI:** cartões menos intrusivos, hierarquia e semântica de cores (ação laranja, online verde-água, alerta âmbar, penalização vermelha).

## Infraestrutura já aplicada

`supabase/002_pitmaster_profiles.sql` aplicado diretamente em `Pitmaster` no Supabase com RLS e políticas SELECT/INSERT/UPDATE por `auth.uid()`.

## Publicar na Vercel

1. Faz **backup local** das provas antes de testar a atualização.
2. Substitui os ficheiros do repositório pelos deste ZIP, sem apagar as tuas variáveis da Vercel.
3. Mantém `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (chave **publishable**, nunca service role).
4. Faz novo deployment na Vercel.
5. Testa numa janela privada: não deve existir acesso ao dashboard sem autenticação.
6. Cria ou inicia sessão e consulta **Perfil** no topo. Abre uma prova e usa o simulador para ver os indicadores de voltas e o menu mobile.
7. Testa também login, logout, regresso à conta anterior e separação dos dados entre contas no mesmo navegador.

## Limitações e cuidados

- Não há ainda associação entre contas pessoais e pilotos: as estatísticas individuais de piloto ficam para uma fase posterior. O cadastro de nomes dos pilotos continua em *Preparar prova / Estratégia*.
- O login é uma barreira real na UI, mas dados guardados localmente continuam no dispositivo. As informações partilhadas entre dispositivos mantêm as permissões e os limites das salas privadas V0.27; não há ainda repositório cloud por utilizador para todas as provas.
- Os dados antigos são atribuídos **à primeira conta autenticada nesse navegador**, não automaticamente a qualquer utilizador.
- O servidor Supabase não altera os destinos autorizados de redirect da Vercel; mantém os URLs configurados anteriormente.
- A integração final com contas reais, o build Vercel e a validação visual em navegador continuam por testar neste ambiente.
- Segurança: o advisor do Supabase assinala a proteção de palavras-passe comprometidas como desativada; confirma a disponibilidade nas definições de Auth. As RPC `SECURITY DEFINER` da sincronização permanecem acessíveis apenas a utilizadores autenticados, como previsto na V0.27, e devem ser revistas antes de lançamento amplo.

## Testes locais

- `npm test` na base V0.28: passou.
- `npm run test:v029`: passou (cálculos de volta, isolamento local, presença dos controlos mobile e autenticação).
- Teste de sintaxe das TS/TSX editadas: passou.
- `npm run build`: não pôde ser concluído neste ambiente sem dependências React, Lucide e Vite; instalação `npm install` não ficou disponível. O deployment Vercel deve ser verificado antes de usar em pista.
