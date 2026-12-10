# Pitmaster V0.41 — Driver Intelligence

## Objetivo

Introduzir uma **área própria de estatísticas de piloto** sem atribuir dados por suposição e sem comprometer as provas ou estratégias existentes.

## Funcionalidades

1. **Estatísticas de piloto:** disponível no menu principal **Pilotos**, no menu **Mais → Estatísticas de piloto**, no **Team Lineup** (tocar num membro) e em **Perfil → Ver as minhas estatísticas**.
2. **Identificação persistente nos novos stints:** quando o piloto começa efetivamente um stint, a Pitmaster regista, junto do nome e da hora de início, o ID da conta associada naquele instante. A confirmação de uma entrada detetada pelo Live Timing também associa o ID correto após a escolha do piloto. Isto evita que uma alteração futura ao nome reatribua turnos já realizados.
3. **Provas com tempos reais:** número de provas, stints concluídos, tempo de condução, stints sem fecho registado e evolução por corrida. Apenas turnos efetivos entram nestas contagens; planos de stint, simulações e pilotos inscritos sem turnos não contam.
4. **Voltas quando existe arquivo local:** melhor volta, mediana e consistência robusta para registos com kart, hora de receção e stint identificado; as voltas não são inventadas quando o arquivo do dispositivo está vazio. O painel não agrega recordes ou ritmo de pistas diferentes num número enganador.
5. **Histórico conservador:** turnos criados antes da identificação permanente da conta são apresentados como *por confirmar* quando o nome coincide com a associação atual; **não entram nos totais identificados**. Dados duplicados entre cloud e dispositivo são consolidados por prova, piloto e início do stint.
6. **Âmbito e privacidade:** as provas de equipa são lidas através das permissões RLS já existentes; provas privadas e arquivos locais continuam restritos à conta e navegador. É possível escolher entre colegas da equipa sem mostrar dados de equipas não partilhadas.
7. **Mobile:** painéis compactos, largura responsiva, valores tabulares estáveis e acesso aos pilotos a partir da navegação principal.

## O que **não** é assumido

- Não há classificação individual oficial nem comparação de diferentes circuitos sem referência calibrada.
- A fotografia, o username e a associação feita pelo gestor da prova **não provam** quem realmente conduziu; as estatísticas refletem o registo operacional da equipa.
- O arquivo detalhado de voltas está guardado no navegador em IndexedDB e não é sincronizado entre dispositivos. A cloud partilha turnos e estratégia, mas não garante o histórico detalhado de voltas.
- Não existe reconstrução retroativa automática dos stints antigos a partir de nomes.
- Não foram implementadas a otimização avançada de armazenamento, a RaceBox nem alterações ao modelo de dados do Supabase.

## Validação

- `npm test`: todas as suites passaram (incluindo `test-v041.mjs`).
- `tsc --strict` do motor de estatísticas passou sem erros.
- Parsing sintático TypeScript/TSX dos componentes alterados passou. Uma verificação de tipos da nova página com interfaces React mínimas também passou.
- `npm run build` não foi possível neste ambiente: faltam dependências locais e o `npm install` falhou com `EAI_AGAIN` para o registo npm. Deve ser confirmado no deployment da Vercel.
- Não houve testes reais no Safari, com Live Timing ou com várias contas simultâneas.

## Atualização

1. Exporta um backup das provas antes da atualização.
2. Substitui os ficheiros do GitHub pelos deste ZIP; mantém as variáveis da Vercel.
3. Confirma o deployment `Ready` e o rótulo `BETA / 0.41`.
4. Em **Preparar prova → Pilotos**, associa as contas antes de iniciar os stints.
5. Executa uma prova de teste, regista uma troca, termina um stint e visita **Pilotos**; confirma que a conta correta recebeu o registo.
6. Repete com outra conta da mesma equipa e confirma a segregação de provas privadas.

**Migração Supabase:** nenhuma; a V0.41 utiliza os campos JSON de turnos já existentes.
