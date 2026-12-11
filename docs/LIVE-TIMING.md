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
