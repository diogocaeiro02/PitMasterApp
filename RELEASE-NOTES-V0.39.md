# Pitmaster V0.39 — Race Reliability

## Objetivo

Reduzir o risco de interpretar dados antigos ou incompletos como factos da corrida, sem perder as funcionalidades da V0.38.

## Melhorias incluídas

### 1. Proximidade em pista mais conservadora
- A análise de karts à frente/atrás só compara passagens no **mesmo ponto de cronometragem e na mesma volta confirmada**.
- Exclui automaticamente karts de voltas diferentes, voltas desconhecidas, passagens demasiado antigas, pontos diferentes e diferenças superiores a 30 segundos.
- Em empate de várias passagens de um kart, usa a que está temporalmente mais próxima da nossa passagem.
- Se o Live Timing estiver desatualizado ou desconectado, deixa de mostrar uma proximidade calculada como atual.
- Mantém o aviso de que **não é GPS** nem intervalo oficial. A mesma volta é condição de comparabilidade, não prova absoluta de vizinhança física.

### 2. Estado da cronometragem mais visível
- Indica a idade do último pacote recebido no cockpit e no mobile.
- Quando o feed passa 45 segundos sem dados, apresenta o estado de alerta e uma ação para abrir a ligação.
- Quando fica desatualizado, a posição oficial do último snapshot deixa de parecer a posição atual; é identificada como **última leitura não atualizada**.
- Simulação e arquivo continuam marcados como dados não oficiais em direto.

### 3. Pits: proteções adicionais
- As transições automáticas dependem de estados `inPit` explícitos e sequenciais do mesmo kart e sessão.
- Contadores que retrocedem são tratados como potenciais resets: não originam falsos eventos.
- A deteção automática suspende-se quando o feed está desatualizado; o regresso à ligação estabelece primeiro uma nova referência.
- Se já existir um pit manual aberto, uma deteção automática não regista outra entrada nem termina o piloto duas vezes.
- Quando uma pit manual é fechada por evento do feed, a Pitmaster pede confirmação do piloto seguinte em vez de assumir um nome.
- O histórico explica que timestamps de eventos inferidos pelo feed podem ser **horas de receção** do navegador, não horários oficiais de cronometragem.

### 4. Race Readiness
- Novo resumo de preparação na página **Preparar prova**.
- Identifica o que falta para decisões de corrida ao vivo: kart, pilotos, regulamento, origem e dados reais do timing, participantes e reconhecimento do nosso kart no feed.
- A checklist leva diretamente ao passo que precisa de ser preenchido.
- Não impede preparar/consultar provas incompletas: o aviso é informativo e conservador.

## O que NÃO foi alterado
- Nenhuma migração Supabase é necessária para esta atualização.
- Sem alterações ao modelo de armazenamento, às equipas existentes, às contas ou às provas guardadas.
- Não foi implementada a ligação RaceBox nem a investigação do histórico retroativo do Apex.
- A otimização de armazenamento continua como desenvolvimento futuro, conforme solicitado.

## Verificações
- `npm test`: bateria completa de testes automatizados passou.
- Novos testes em `test-v039.mjs`: carros dobrados, voltas desconhecidas, pontos diferentes, passagens antigas, última receção de timing, estados da fonte, transições de pit e checklist de preparação.
- Análise sintática TS/TSX dos ficheiros alterados incluída no teste novo.
- **Não validado:** build de produção Vite/React neste ambiente sem dependências React, Vite e Lucide instaladas; validação visual no Safari/Android e teste com feed real.

## Atualização
1. Exporta um backup das provas locais antes de substituir o código.
2. Substitui os ficheiros da V0.38 pelos deste ZIP no repositório, mantendo as variáveis de ambiente na Vercel.
3. Verifica que a Vercel compila e publica com estado `Ready`.
4. Confirma `BETA / 0.39` e testa uma corrida fictícia no simulador antes de utilizar dados reais.
5. Em testes de pit, distingue as horas de receção das horas oficiais do Live Timing.
