# Live Timing, proximidade e Copilot

## Integrações experimentais

O Pitmaster normaliza mensagens das fontes **Apex**, **RaceFacer** e dados manuais/simulados. Os sistemas externos não constituem APIs universais garantidas: a pista pode alterar endpoint, colunas, evento, sessão ou autorização. Ao escolher uma pista da biblioteca, confirma sempre o evento ativo antes de usar os dados.

### Apex — observações técnicas

- Uma origem observada em Campillos foi `wss://live-data.apex-timing.com:9373/`, mas **não é um endereço universal**; uma porta observada noutra pista também não o é.
- Mensagens iniciais podem conter `init|p|`, `track||`, `title2||`, `grid||` e `com||`; atualizações de tabela incluem `rNcM|classe|valor`.
- `llp` representa a última volta e `blp` a melhor; sinais `rN|*|...` indicam eventos, mas não garantem que o valor interno seja o tempo oficial da volta. A leitura de `llp` continua determinante.
- O parser interpreta conteúdos HTML num DOM isolado, sem injetar HTML arbitrário diretamente no cockpit.

### RaceFacer

As mensagens observadas utilizam Socket.IO e a estrutura/identificador da sessão depende da prova. Não pressupor que nomes, salas, karts e colunas são constantes entre circuitos.

## Confiança dos indicadores

- **Ao vivo:** mostrar última atualização e distinguir dados frescos de feeds desligados/antigos.
- **Proximidade:** baseada em passagens recebidas pelo navegador, não em GPS ou hora oficial. Só comparar pontos e voltas compatíveis; indicar ausência de dados quando necessário.
- **Pace Intelligence:** tendência por uma janela pequena de voltas recentes; não prova por si que o piloto melhorou ou que a pista ficou mais lenta.
- **Race Control:** warnings e penalizações comunicados não equivalem automaticamente a penalizações cumpridas ou aplicadas ao resultado final.
- **Copilot e estratégia:** cenários de pit/ritmo são extrapolações condicionais às regras e tempos conhecidos. Um plano “válido” não garante chegada à pit no limite nem uma posição final prevista.
- **Simulador:** dados fictícios devem manter identificação explícita e nunca contam como resultados reais.

## Teste antes de uma corrida

Confirmar endpoint/autorização, volta e kart corretos, diferença entre qualificação e endurance, perda/retoma da rede, pit manual e automática, mudança de piloto, dobragens, ordem das mensagens e casos de zero voltas. As recomendações nunca substituem o regulamento ou a cronometragem oficial.

## Apex Timing — V0.44

O protocolo Apex pode enviar `init|r|` seguido de `grid||<tbody>...</tbody>` com vários comandos **separados por espaços** no mesmo pacote (não apenas por novas linhas). O parser deve restaurar `<table>` antes de analisar o HTML e mapear as colunas usando `data-type` no cabeçalho, porque os índices `c1`, `c2`, etc. variam conforme a pista e a sessão.

As atualizações `rNcM|classe|valor` alteram uma célula da linha `rN`; `rN|#|posição` altera a posição; `rN|*|...` e `rN|*i1|...` representam marcadores de passagens que devem ser interpretados de forma conservadora. O conteúdo numérico desses marcadores não é automaticamente o tempo da volta. A contagem `dyn1|countdown|valor` é observada em milissegundos.

A captura de teste de **Race 31 / KIP 1270m** contém 12 karts. É uma corrida normal, não uma endurance: não se deve inferir o número de pits, duração dos stints ou regras de endurance. A outra captura de um servidor Apex tem atualizações `r5c6`, `r5c9`, mas o respetivo cabeçalho inicial não foi fornecido; não inventar o significado das colunas.

O estado **WebSocket ligado** não significa **classificação interpretada**. Confirmar participantes e frescura dos pacotes antes de utilizar dados operacionais. Esta versão não descobre automaticamente a ligação WSS a partir de uma página HTTPS.

## Capturas e correções adicionais V0.45

Fixtures em `tests/fixtures/`: Race 31 (12 participantes) e Sessie 36/37 (2 → 10 participantes). As mensagens `dyn1|text|00:13:30` definem temporizador em formato humano; `rN|*out|0` não é uma nova volta; `light|lf|` com comunicado `com||...data-flag="chequered"` sinaliza conclusão. `init|p|` de uma nova sessão reinicia os dados anteriores. Um WebSocket ligado pode estar sem classificação, e o URL HTTPS público não é automaticamente equivalente a uma API de cronometragem.

## Nota V0.46 — atualização completa da grelha sem reinício

Em Apex, receber `grid||<tbody>…</tbody>` durante a **mesma sessão** atualiza a tabela atual de participantes, mas não apaga passagens nem históricos de voltas previamente confirmados. O reset mantém-se associado a `init`, para não misturar duas sessões. O teste utiliza uma grelha capturada e compara os históricos antes e depois do refresh.
