# Pitmaster V0.26 — sessões, penalizações e colaboração experimental

## Implementado no código

- **Sessões:** o tipo de sessão ativa tem prioridade sobre o seletor antigo de fases. Time Attack utiliza a análise por melhor volta. As sessões sem regras continuam utilizáveis.
- **Penalizações na projeção:** penalizações **pendentes** com tempo (segundos) ou voltas conhecidos alteram apenas a **projeção estimada**. Penalizações anuladas/cumpridas não são aplicadas novamente. Stop & Go, Drive Through e penalizações a cumprir na próxima box ficam identificadas como não modeladas; a entrada em box **não** as confirma.
- **Categorias:** a classificação virtual mostra a posição prevista na categoria, e o Copilot inclui rivais da mesma categoria nos detalhes.
- **Live Timing:** reconexão automática com atraso progressivo nos conectores Apex e RaceFacer. A ligação continua experimental e dependente do acesso disponibilizado pela pista.
- **Arquivos:** apagar uma prova remove também as sessões guardadas no IndexedDB, após confirmação; mantém-se a possibilidade de exportar backup completo antes.
- **Duplicação:** uma prova duplicada não herda o número do kart selecionado e mantém as sessões em estado planeado.
- **Cloud opcional:** cliente de salas partilhadas, login Supabase por email, sincronização periódica de dados operacionais da sessão e proteção de versões para evitar substituições silenciosas. Fica desativado sem configuração da cloud.
- **CI:** workflow GitHub Actions com testes e build em push/pull request.

## Limitações e riscos assumidos

- A sincronização cloud não foi ensaiada com um projeto Supabase real nem com dois computadores. É **beta**, não uma garantia operacional. Não sincroniza cronometragem bruta ou arquivos históricos, não implementa uma fila offline e não resolve automaticamente conflitos entre edições simultâneas.
- A previsão de penalizações **não interpreta regulamentos particulares** nem sabe se a classificação oficial já aplicou uma penalização. Este cenário deve ser validado manualmente antes de uma decisão.
- O modelo antigo de fases continua acessível para preservar as provas existentes. A migração visual integral para um só ecrã Ao Vivo ainda não está concluída.
- Continua por validar uma endurance real, a integridade de todos os feeds Apex/RaceFacer, e a qualidade do Copilot/Traffic Intelligence com dados de pista.
- **Build e E2E/browser não verificados neste ambiente** porque não há dependências React/Vite instaladas. A compilação foi acrescentada ao CI, não substitui testes locais.

## Instalar

```bash
npm install
npm test
npm run build
npm run dev
```

Para testar cloud, lê `CLOUD-SETUP.md`. Não coloques `service_role` ou chaves secretas no frontend.
