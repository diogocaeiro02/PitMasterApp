# Pitmaster V0.25 — UX Reset

Data: 09/12/2026
Base: V0.24.1
Estado: **candidata a testes; não certificada para utilização como fonte única de decisões em corrida.**

## Implementado

- **Race Control desktop** (`src/RaceControlDesktop.tsx`): posição, pace e voltas em linha sem cartões; participantes e rivais numa tabela; Copilot e box em painéis operacionais.
- **Menos navegação:** Ao Vivo, Análise e menu Ferramentas. A sessão ativa pode ser escolhida na faixa da competição.
- **Personalização desktop:** é possível esconder a tabela e o painel de box secundário, trocar a ordem das duas colunas, arrastar os respetivos cabeçalhos e repor o layout. O estado fica no `localStorage` por navegador. Não se pode ocultar um pit ativo ou um alerta prioritário.
- **Vista avançada recolhida:** os módulos anteriores continuam acessíveis, sem ocuparem o ecrã principal.
- **Mobile:** ação principal, Pace Intelligence `P10/P27`, posição e última volta; ferramentas secundárias recolhidas no menu Mais opções e operações. A vista técnica continua disponível quando solicitada.
- **Sessões:** corrigida a persistência quando só se altera uma regra e reduzido o risco de herdar operações de outra sessão. Alterações às regras são registadas no histórico de configurações.
- **Qualificação:** utilização da sessão universal ativa para selecionar e armazenar o snapshot apropriado.
- **Backup completo:** exportação/importação JSON de dados `localStorage` e sessões IndexedDB, com confirmação e validação de estrutura. Uma cópia parcial por corrida continua disponível por compatibilidade.
- **Estilos:** oito CSS históricos consolidados em `src/pitmaster.css`, mantendo a compatibilidade das outras páginas; novos estilos do Race Control estão isolados no fim desse ficheiro.
- **Sem identificação fixa:** a equipa e o kart continuam sem valores assumidos em provas novas. A seleção de kart permanece explícita.
- **Comentários:** simplificados os comentários antigos demasiado extensos; ficam apenas notas técnicas curtas quando necessárias.

## Parcial ou experimental

- Ainda coexistem elementos de navegação e fases antigas por baixo das páginas simplificadas; não foi feita migração total de todos os motores para o modelo de sessões v2.
- Apex/RaceFacer, Traffic Intelligence, previsões virtuais e alertas de stint exigem validação com dados reais.
- Drag-and-drop reorganiza duas zonas do novo cockpit desktop; não é ainda um editor livre de dimensões e posições de todos os elementos.
- O backup restaura o arquivo e o estado local, mas não sincroniza automaticamente computadores nem substitui um serviço cloud.

## Não incluído

- Supabase, autenticação, sincronização em tempo real, controlo de conflitos e modo offline partilhado.
- Aplicação automática de penalizações nas projeções e Copilot com conhecimento integral das categorias.
- Race Replay avançado ou previsão validada de tráfego à saída da box.
- Reconstrução completa da Estratégia e da Análise, nem testes no browser automatizados.

## Validação

Os **36 scripts de teste** passaram com `npm test`; os **56 módulos TypeScript/TSX** passaram na verificação de sintaxe e as folhas CSS foram analisadas sem erros. O ZIP foi verificado separadamente. **`npm run build` não pôde ser concluído neste ambiente**, porque `npm install` falhou ao contactar `registry.npmjs.org` (`EAI_AGAIN`). Verifica no Mac antes de publicar e utiliza `QA-V0.25.md` para teste de navegação.
