# Pitmaster V0.23 — Traffic Intelligence, Cockpit Personalization & Session Archive

## O que mudou

1. **Traffic Intelligence no Copilot** — combina evolução do ritmo da nossa equipa vs a dos outros karts e passagens da frente no mesmo checkpoint. Deteta sinais de possível grupo lento e estima o custo de manter o ritmo degradado por mais duas voltas. Nunca interpreta passagens como GPS nem garante que um pit permita regressar a pista livre.
2. **Simulação de pit antecipado por tráfego** — quando existe pit obrigatório ainda por realizar, janela legal com margem suficiente, mínimo de pit definido e dados Live Timing recentes, o Copilot destaca a opção **simular** um pit antecipado. Não regista nem executa o pit automaticamente; mantém a validação e a confirmação manual do plano. Situações regulamentares críticas têm prioridade absoluta.
3. **Cockpit personalizável** — arrastar e largar os cinco blocos do dashboard (Lap Performance, Indicadores, Copilot, Proximidade e Rivais, Pits). Dentro dos Indicadores, a ordem de Posição / Tempos / Projeção também é configurável. Em mobile existe alternativa com setas para mover blocos; nunca se exige gestos de arrastar. A preferência fica guardada **por navegador/dispositivo**, sem modificar uma prova.
4. **Nova identidade cromática** — grafite/carbono, laranja racing como assinatura, ciano para sensor/timing, violeta para projeções, amarelo para aviso e vermelho para risco. Tipografia Rajdhani nos títulos e valores, IBM Plex Sans no corpo, com alternativas locais caso os Google Fonts não carreguem. Mantêm-se algarismos tabulares e larguras estáveis nos cronómetros.
5. **Arquivo local de sessões** — armazenamento IndexedDB por competição+sessão, sem misturar dados de simulação, guardando voltas, amostras de classificação, pilotos, pits e ocorrências. Acesso a **Sessões guardadas** na página Corrida, estatísticas e exportação JSON por sessão. Não substitui resultados oficiais e depende do espaço de armazenamento disponível.
6. **Testes** — `npm test` executa os testes antigos e os novos testes Traffic Intelligence, gates do Copilot, arquivo e layout.

## Limitações relevantes

- **Não existe sincronização entre dois PCs**: `localStorage` e IndexedDB são locais a cada navegador. Em dois separadores no mesmo dispositivo, as edições concorrentes ainda não têm resolução de conflitos. Para uso por vários operadores ao mesmo tempo será preciso serviço autenticado, base de dados comum, eventos em tempo real, controlo de concorrência e estratégia de funcionamento offline.
- **Não há GPS nem previsão de saída da box em pista livre**. O Copilot sugere apenas analisar uma oportunidade; não compara uma alternativa real de reentrada com a posição dos rivais, nem sabe o custo completo de um pit adicional.
- **Dependência da fonte de dados**: nem todas as plataformas fornecem passagens, setores, pit status e tempo com a mesma frequência. O detetor funciona apenas com dados suficientes e recentes.
- **Arquivo local não é backup partilhado**. Exporta os JSONs depois de cada prova e não apagues os dados do navegador se quiseres manter o histórico.
- **Compilação completa Vite no ambiente de desenvolvimento ainda não concluída**, por indisponibilidade do registo npm. Executar `npm install && npm test && npm run build` no Mac antes de fazer commit/deploy.

## Atualizar GitHub/Vercel

Copiar o conteúdo desta pasta para a raiz do projeto `PitMasterApp`, preservando `.git` e `node_modules` apenas no disco local (nunca no Git). Executar os testes e o build antes do push:

```bash
npm install
npm test
npm run build
git add -A
git commit -m "Pitmaster V0.23 - Traffic Intelligence and Archive"
git push origin main
```
