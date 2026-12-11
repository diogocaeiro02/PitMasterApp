# PITMASTER — Race Intelligence (V0.49.1)

Webapp de apoio a equipas de karting, para preparação, qualificação, corridas endurance e análise de pilotos. React 19, TypeScript, Vite 6 e Supabase. Interface em português (Portugal).

## Instalar e validar

Requisitos: Node.js 22 e npm com acesso à Internet.

```bash
npm install
npm test
npm run build
npm run dev
```

A Vercel executa `npm run build` (`tsc -b && vite build`) e publica `dist/`. **Os testes Node passaram nesta versão; a compilação completa React/Vite não foi executável no ambiente de preparação devido à indisponibilidade das dependências npm.** Não publiques em corrida real sem verificar Vercel `Ready`, navegação e uma sessão Apex real.

## Correção V0.49.1 — Build TypeScript na Vercel

- Corrigido `TS2339` na chamada do cockpit `stintAutomatic={shownTurn?.source==='estimated'}`.
- `src/main.tsx` importa agora `DriverData` de `raceWorkspace.ts` (tipo único, incluindo o campo opcional `source` em cada stint), em vez de declarar um `Turn` local incompatível.
- Incluído teste de regressão para evitar que um tipo duplicado sem `source` volte a entrar no projeto.
- Sem alterações ao comportamento funcional, Supabase ou estratégia; é uma correção de compilação da V0.49.
- Todos os testes Node passaram. **Build completo ainda não foi reproduzido aqui** porque o registo npm está inacessível (`EAI_AGAIN`). É necessário confirmar `npm run build` no próximo deploy da Vercel.

## Atualização V0.49 — Fim de corrida, stints automáticos e categorias PRO/AM

- **Fim de prova**: marcador Apex de bandeira de xadrez (`light|lf` + `com` com `data-flag="chequered"`) ou encerramento manual da sessão fecha os stints abertos e congela o tempo do HUD e do cartão Operar. Perda de ligação e countdown 0 **não** são prova suficiente para fechar automaticamente. Há opção de reabrir a sessão, sem recriar histórico falso.
- **Acompanhamento automático**: quando há evidência de corrida em direto, inicia um turno inferido se ainda não existe nenhum; uma alteração observada `+1` no contador de pits pode marcar uma fronteira de stint **estimada**, não um pit confirmado. A atribuição de pilotos provém do plano, ou, havendo um único piloto, desse piloto; caso contrário mostra «Piloto por confirmar». Uma estimativa não deve ser interpretada como registo oficial.
- **Simulação de stints**: uma linha temporal distribui os stints previstos pela duração e plano da prova; pode ser consultada mesmo quando o feed deixa de publicar tempo restante no fim da prova. Sem relógio disponível, todos os segmentos ficam como `previstos`, não é inferido o stint ativo. Sem duração e plano suficientes não são fabricados stints.
- **Classificação PRO / AM**: cada kart/equipa dispõe de dropdown diretamente na tabela de classificação oficial e virtual. As opções **PRO** e **AM** estão disponíveis imediatamente; classes adicionais podem ser definidas em «Gerir categorias». O resultado é guardado nos add-ons da sessão, sincronizado pelo mecanismo de snapshot existente e utilizado no filtro e ranking por classe. Não altera posições oficiais nem os dados da fonte Apex/RaceFacer. Edição apenas para operadores com permissão na prova; vista histórica e simulação não alteram dados reais.
- **Âmbito da categoria**: por sessão, chave do kart reportada pelo timing. Se o kart de uma equipa mudar, é necessário voltar a atribuir a categoria nessa sessão; não se presume identidade entre números diferentes.
- **Limites**: quando Apex não transmite paragens ou identificação do piloto, a sequência automática é uma **estimativa** e não confirma duração de box ou mudanças reais. O frontend ainda necessita `npm ci/npm install` e `npm run build` num ambiente com dependências. Sem publicação na Vercel.

### Validação

`npm test` executa os testes anteriores e `test-v049.mjs`, incluindo fim, cronómetro congelado, projeções, atribuições PRO/AM e isolamento por sessão. Não substitui QA visual e em pista.

---

## Atualização V0.48 — interpretação de META com precisão de milissegundos

- **Correção comprovada com frames reais Apex fornecidos a 11/12/2026:** `r4971|*|51387|` indica passagem pela meta com provável volta de **51.387 s**; `r4972|*|49807|` indica **49.807 s**. O parser anterior guardava a célula `Last lap` da grelha, que pode ainda conter o tempo anterior, como `52.452` e `51.537`.
- O evento `*` com duração inteira válida passa a ser fonte prioritária para histórico e última volta; aceita-se um segundo campo numérico sem o transformar numa volta nova.
- Atualização tardia do contador de voltas, nos cinco segundos depois da passagem, completa o registo em vez de duplicar a volta. Reenvios de META no prazo de três segundos são ignorados para histórico.
- Estilos não confirmados, como `*in`, e texto do relógio numa célula de grelha são conservados sem gerar voltas falsas. O identificador `r4971` é **ID de linha Apex**; só a `grid` inicial permite obter o número verdadeiro do kart.
- **Limitações:** esta captura tem apenas ~13 segundos e não permite confirmar ritmo recente, voltas anteriores à ligação, setores ou posição física entre karts. Tal requer mais eventos e a grelha inicial. Não foi realizado deployment nem testes de browser; não é necessária nova migração Supabase.

## Atualização V0.47 — cockpit com leitura parcial do Apex

- **Problema identificado no ecrã:** a grelha Apex fornece posições, última e melhor volta, mas só fornece histórico em tempo real quando o navegador recebe passagens/contadores novos. Ao iniciar o stint há 14 segundos, é normal ainda não existir uma volta desse stint; o cockpit deixava vários indicadores sem explicação, mesmo com dados da tabela.
- **Voltado ao utilizador:** mostra rivais adjacentes da **classificação** quando ainda não existem passagens comparáveis, mas nunca os apresenta como proximidade física nem inventa segundos. Continua a privilegiar intervalos no mesmo ponto e mesma volta quando estes são recebidos.
- **Cobertura do feed:** nova faixa com número de karts na grelha, voltas recebidas desde a ligação e passagens confirmadas. É possível perceber claramente o que já existe e o que ainda é desconhecido.
- **Última volta:** quando não existe uma volta registada no stint, apresenta a última volta comunicada pelo feed com o rótulo «Última volta (feed)»; não a atribui falsamente ao stint em curso.
- **Apex sem marcadores `rN|*`:** se o contador de voltas aumentar e o fornecedor enviar `llp`, regista a duração comunicada como volta com origem no contador. Não gera uma passagem artificial para calcular gaps de milissegundos. Eventos META posteriores confirmam a mesma volta sem a duplicar.
- **Pistas rápidas e longas:** remove limites fixos de 40 s/240 s que ainda ocultavam voltas válidas no dashboard, gráficos, análise de stints, arquivo, comparação de rivais e alertas. Leituras inferiores a 10 s ou superiores a 20 min continuam excluídas; a mediana de referência desconsidera outliers muito lentos.
- **Testes:** toda a bateria `npm test` passou, incluindo `test:v047` com fixtures Apex, 30 s, classificação sem passagens e separação entre sessões.

**Limitação importante:** a página não consegue recuperar, só por ver a tabela inicial, a sequência de voltas anterior à ligação nem o gap real em pista. Se o servidor não enviar eventos suficientemente informativos, os campos dependentes dessas medições continuam indisponíveis e explicados. O build React/Vite e o QA no navegador não foram certificados neste ambiente porque faltam as dependências npm. A V0.47 não foi publicada automaticamente na Vercel. Nenhuma migração Supabase é necessária.

## Atualização V0.46 — estabilidade e dados fiáveis

- **Apex**: receção de uma nova grelha na mesma sessão não elimina passagens nem voltas já recebidas. A `init` de uma nova sessão mantém o comportamento correto de reiniciar o histórico de cronometragem.
- **Driver Intelligence**: voltas de pistas rápidas (por exemplo, 30 segundos) deixam de ser excluídas pelo filtro anterior de 40 segundos. Voltas de circuitos longos são aceites até 20 minutos, mantendo a exclusão de leituras obviamente inválidas e a comparação restrita ao mesmo traçado.
- **Privacidade e contexto**: o contexto «Provas privadas» deixa de carregar provas partilhadas das equipas e o seletor de piloto apresenta apenas o próprio perfil. Na equipa, continuam acessíveis os pilotos autorizados.
- **Interface**: melhor foco por teclado, nomes longos no seletor e navegação horizontal em separadores no telemóvel; campos de identidade da equipa sincronizados após atualização remota.
- **Regressão**: fixtures Apex e testes das permissões, dados de piloto e navegação incluídos em `npm test`.

**A V0.46 não acrescenta migrações SQL.** Preserva a V0.45 e todas as melhorias anteriores. O estado real do deployment e a ligação live continuam por validar em navegador.

## Supabase e autenticação

Configura as variáveis públicas `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em `.env.local` e na Vercel. **Nunca exposes `service_role`, passwords, tokens ou outras credenciais no frontend.** A inscrição pública continua desativada; os novos utilizadores entram por convite de administrador.

**A migração V0.45 `supabase/008_pitmaster_team_operations.sql` já foi aplicada ao projeto Supabase de produção ligado à Pitmaster nesta conversa**. Contém alcunhas por membro, identidade da equipa, log de alterações e RPCs protegidas para gestão de cargos, saída/remoção, transferência de responsabilidade e edição da identidade. No projeto existente, **não a executes outra vez por rotina**; para um projeto novo consulta todas as migrações pela ordem e revê as políticas RLS.

A função administrativa `pitmaster-admin-directory` continua protegida. Convites por email ainda dependem do SMTP do Supabase: sem SMTP próprio, continuam sujeitos a limites. A versão **não implementa reenvio/cancelamento de convites pendentes nem instalação automática de SMTP**.

## Organização da aplicação

- **Provas:** selecionar contexto pessoal ou equipa no novo seletor; criar equipas **fora** da gestão da equipa; calendário e provas da equipa.
- **Gerir equipa:** só a equipa ativa; separadores Membros, Identidade, Acessos e convites, Atividade. Mudar cargos e alcunhas, remover membros ou sair, transferir responsabilidade (apenas responsável), ver alterações e configurar logo/nome/sigla/cor/descrição.
- **Dentro da prova:** cockpit Ao Vivo, Qualificação, Estratégia, Análise e Preparar. O Modo Foco pertence à corrida, não à navegação global.
- **Preparar:** 6 passos alinhados: Prova → Sessões → Regulamento → Pilotos → Live Timing → Revisão. Criar/editar uma sessão não a ativa automaticamente.
- **Pilotos → Driver Intelligence:** Resumo, Evolução, Pistas, Histórico e Comparar. Nunca apresenta uma «melhor volta global» entre pistas diferentes. Apenas stints concluídos com ID confirmado contam; comparações exigem histórico da mesma prova e pista e amostra mínima de voltas.
- **Biblioteca de Pistas:** configurações de pista e fonte reutilizáveis; URL público HTTPS como referência não substitui a ligação WSS em direto.

## Apex Timing (V0.44 + V0.45)

O parser reconstrói `grid||<tbody>` e interpreta múltiplos comandos na mesma mensagem. Foi testado com **capturas reais fornecidas pelo utilizador**: Race 31 (12 karts) e Sessie 36 → 37 (2 → 10 karts), incluindo `dyn1|countdown`, `dyn1|text`, `light|lf`, `*out`, bandeira de xadrez e nova mensagem `init|p|`. Uma nova sessão Apex limpa o estado anterior e não altera automaticamente a fase configurada na Pitmaster. Continua a ser experimental: o formato depende do servidor e uma ligação WebSocket por si só não garante classificação.

A descoberta **automática e fiável de uma ligação WSS a partir de qualquer URL HTTPS não está implementada**. Exige suporte/publicação autorizada da fonte de cronometragem; nunca inventar endpoints.

## Dados, provas e segurança

Faz backup antes de atualizar e mantém o histórico real intacto. A cloud não substitui todos os históricos de voltas locais; algumas métricas podem estar indisponíveis. O acesso às equipas é revalidado no Supabase, não apenas na interface. Remover alguém da equipa não apaga a sua conta ou histórico. Os dados oficiais de pista e as regras do organizador têm sempre prioridade sobre projeções da app.

**Otimização avançada de armazenamento e arquivo de centenas de provas:** adiada para desenvolvimento futuro, conforme pedido.

## Documentação de suporte

- [`docs/DEPLOY.md`](docs/DEPLOY.md) — atualização segura e validação na Vercel.
- [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) — responsabilidades da app e dados.
- [`docs/LIVE-TIMING.md`](docs/LIVE-TIMING.md) — protocolo Apex, fixtures e limites.
- [`docs/VALIDACAO.md`](docs/VALIDACAO.md) — testes e checklist pós-deployment.
- [`docs/ALTERACOES.md`](docs/ALTERACOES.md) — o que foi alterado, pendências explícitas.
