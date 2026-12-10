> **NOVO V0.40 — STRATEGY INTELLIGENCE:** comparação de consequências antes de aplicar uma simulação, atalhos de cenário, verificação de novas violações e proteção de stints reais e do plano ativo contra conflitos. Ver [RELEASE-NOTES-V0.40.md](RELEASE-NOTES-V0.40.md) e [QA-V0.40.md](QA-V0.40.md). Não requer migração no Supabase.

> **NOVO V0.39 — RACE RELIABILITY:** proximidade por volta e ponto confirmados, controlo de dados desatualizados, proteção contra pits duplicadas e Race Readiness. Ver [RELEASE-NOTES-V0.39.md](RELEASE-NOTES-V0.39.md) e [QA-V0.39.md](QA-V0.39.md).

> **NOVO V0.37:** fotos de piloto, Team Lineup da equipa e menus separados. Ver [RELEASE-NOTES-V0.37.md](RELEASE-NOTES-V0.37.md) e [QA-V0.37.md](QA-V0.37.md).

> **Atualização V0.34 — CONTROL TOWER:** consultar [CHANGELOG-V0.34.md](CHANGELOG-V0.34.md), [UX-DESIGN-V0.34.md](UX-DESIGN-V0.34.md), [QA-V0.34.md](QA-V0.34.md). Pré-visualização ilustrativa: [PREVIEW-UI-V034.html](PREVIEW-UI-V034.html).

## Pitmaster V0.31 — provas, convites e usernames de piloto

Consulta `RELEASE-NOTES-V0.31.md` e `supabase/email-templates/invite.html` para o template de convite. O perfil do administrador já está configurado no projeto Supabase.

## Pitmaster V0.30 — acesso por convite e administrador

Consulta `RELEASE-NOTES-V0.30.md` para configuração e notas de segurança.

> **V0.27:** suporte Supabase Free opcional (beta). Consulta `CLOUD-SETUP.md` e `RELEASE-NOTES-V0.27.md` antes de ativar.

# Pitmaster V0.26 — Universal Race Control

Projeto experimental de apoio à gestão de corridas de karting. A aplicação funciona localmente no navegador, sem precisar de introduzir duração, pilotos, pits ou regulamento para criar uma prova.

## Instalação

```bash
npm install
npm test
npm run build
npm run dev
```

O projeto utiliza React 19, TypeScript e Vite 6. A V0.26 acrescenta suporte experimental de colaboração via Supabase, mas continua funcional sem cloud. Para publicar, o build tem de passar na tua máquina e o funcionamento deve ser confirmado num navegador real.

## Utilização

1. Abre **Provas** e cria uma competição. Nenhum campo é obrigatório.
2. Entra em **Ao Vivo**. Quando existir cronometragem, seleciona explicitamente o kart da tua equipa.
3. Usa **Personalizar** para mudar a disposição do Race Control desktop. As preferências ficam guardadas neste navegador.
4. A opção **Vista avançada** abre as ferramentas detalhadas da versão anterior.
5. **Ferramentas** dá acesso à estratégia, qualificação e preparação. A fase ativa pode ser selecionada na faixa da prova.
6. No mobile, as informações essenciais aparecem primeiro. Operações secundárias estão em **Mais opções e operações**.
7. Em **Definições → Backup neste dispositivo**, podes exportar ou restaurar provas, regras e sessões arquivadas.

## Cuidados importantes

- Não há sincronização entre PCs. O mesmo evento aberto em dois computadores pode apresentar estratégias e registos locais diferentes.
- Apex e RaceFacer são integrações experimentais; confirma a fiabilidade do feed antes da corrida.
- As penalizações registadas manualmente **não** são automaticamente aplicadas à classificação virtual.
- A deteção de tráfego é heurística. Uma sugestão de pit não substitui o regulamento e a confirmação da reentrada.
- O Pace Intelligence é um ranking pelo ritmo recente: `P10/P27` indica 10.º melhor ritmo entre 27 karts com amostras comparáveis. Sem dados suficientes, apresenta `—/P27`.
- Histórico completo do navegador: `localStorage` e IndexedDB. Faz backups antes de limpar dados do navegador ou mudar de computador.
- A experiência real de corrida ainda precisa de testes E2E e validação em kartódromo.

Lê [RELEASE-NOTES-V0.25.md](RELEASE-NOTES-V0.25.md), [QA-V0.25.md](QA-V0.25.md) e [README-DEPLOY-VERCEL.md](README-DEPLOY-VERCEL.md).

## Novidades da V0.26

- Tipo de sessão prioritário nas vistas de qualificação/treinos/corrida.
- Penalizações pendentes de tempo e voltas consideradas, com limitações, na classificação projetada.
- Rivais da categoria integrados nos detalhes do Copilot.
- Reconexão automática Apex e RaceFacer, ainda experimental.
- Eliminação do arquivo local de sessões ao apagar a prova.
- Sincronização cloud opcional em beta. Consultar `CLOUD-SETUP.md` e `supabase/001_pitmaster_rooms.sql`.
- Pipeline GitHub Actions de testes e build.

Consulta `RELEASE-NOTES-V0.26.md` antes de publicar. Não foram realizados testes em corrida real nem foi possível fazer um build local completo neste ambiente.

## Contas V0.28
Ver `RELEASE-NOTES-V0.28.md`, `CLOUD-SETUP.md` e `QA-V0.28.md` para o primeiro login com palavra-passe e ligação ao Supabase.

## V0.29 — Autenticação obrigatória, perfil e navegação mobile

Ver [RELEASE-NOTES-V0.29.md](./RELEASE-NOTES-V0.29.md). Configura as duas variáveis públicas `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` na Vercel. A tabela `pitmaster_profiles` já foi instalada no projeto Supabase, com RLS para cada utilizador.

## V0.32 — Equipas e provas na cloud

Aceder a **Provas → Espaço da equipa**. Selecionar «As minhas provas privadas» para dados não partilhados ou criar uma equipa. Quando o gestor cria uma prova com a equipa selecionada, os restantes membros veem-na automaticamente no seu dispositivo.

Para permitir o acesso de alguém à equipa: primeiro o administrador global da Pitmaster envia o convite de conta; depois de o destinatário confirmar a conta, o responsável/gestor da equipa adiciona-o em **Gerir / ver membros**, escolhendo o papel. Pilotos e leitores podem consultar; responsáveis e gestores podem alterar a estratégia partilhada.

A V0.32 utiliza as variáveis de ambiente já existentes (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`), sem novas credenciais. A migração `supabase/005_pitmaster_teams.sql` já foi instalada no projeto Supabase desta aplicação. **Não a apliques outra vez sem necessidade.**

**Atenção:** provas pessoais anteriores não passam automaticamente para a cloud. Faz um backup antes de atualizar. Para uma prova partilhada usa o espaço da equipa. A aplicação consulta a cloud periodicamente; não depende de um operador dedicado, mas não garante entrega instantânea nem substitui um feed de Live Timing em cada dispositivo. Em conflitos, guarda os dados locais antes de receber as alterações remotas.
