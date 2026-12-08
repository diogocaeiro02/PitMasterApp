# Pitmaster 0.24.0 — Mobile Pit Wall & Universal Sessions

## Entregue nesta versão

- **Pit Wall mobile (<=760px):** interface móvel específica, com próxima ação em destaque, indicador de ritmo e posição; acesso rápido a pits, penalizações, arquivo e preparação. O painel completo continua acessível através de «Ver painel completo».
- **Pace Intelligence mobile:** mostra **somente a classificação do ritmo** `P10/P27` (sem gráficos de ritmo no cartão). Calculado a partir da mediana das até cinco voltas válidas mais recentes de cada kart (mínimo 2). Exclui voltas com duração implausível ou desproporcional à melhor volta recente do mesmo kart (filtro heurístico, ainda sujeito a validação em pista) e apresenta `—/P27` se não existirem dados suficientes de todos os participantes. O critério pode ser ajustado após validação com dados reais.
- **Categorias opcionais:** criar classes AM, PRO ou outras, associar karts e consultar posição geral vs. posição na categoria. Quando não há categorias, nada é obrigatório.
- **Penalizações opcionais:** registo manual de penalização, tipo, valor e observações; estado pendente/cumprida/anulada e histórico de alterações. **Um pit não marca automaticamente uma penalização como cumprida**.
- **Sessões independentes:** turnos, pits, estratégia e regras são guardados por corrida e sessão; troca de sessão limpa a classificação anterior, sem fabricar dados. A primeira sessão criada a partir do hub sem sessão começa sem herdar registos operacionais.
- **Pós-análise:** snapshots de categorias e penalizações passam a integrar o arquivo local em IndexedDB e exportações JSON, incluindo sessões com atividade manual apenas.
- **Copilot universal:** regras desconhecidas não são tratadas como obrigações de endurance. Sem limite de stint configurado não emite alertas regulamentares falsos nem exige configurar pilotos/pits. Copilot continua experimental e conservador nas sugestões de tráfego.
- **Preservado da V0.23:** simulador isolado, heurística de tráfego, drag-and-drop nos painéis desktop, arquivo em IndexedDB, RaceFacer/Apex experimental, classificação e estratégia anteriores.

## Limitações e comportamento deliberado

1. **Sem cloud**: cada PC/navegador tem dados locais próprios; não há sincronização multiutilizador ou resolução distribuída de conflitos.
2. **Penalizações**: registo manual, sem contabilização automática do cumprimento em pit nem impacto automático garantido nas projeções. Seguir sempre o Race Control e o regulamento oficial.
3. **Pace Rank**: requer pelo menos duas voltas válidas de cada kart incluído na classificação. Pode mostrar `—/P27` nos primeiros minutos ou em fontes incompletas; não equivale à classificação oficial.
4. **Live Timing**: integrações e cronometragem continuam sujeitas a alterações dos provedores. Não utilizar o Pitmaster como única fonte para decisões de segurança/regulamento.
5. **Sessões prévias**: o código conserva o armazenamento legado. Na primeira abertura de dados antigos, confirmar o vínculo de regras/turnos à sessão correta.
6. **Build**: executados 31 scripts de teste (`npm test`), typecheck estrito dos módulos de domínio e validação estática dos componentes com assinaturas temporárias. **Não foi possível instalar as dependências do frontend neste ambiente; build de produção e teste visual em navegador não estão certificados.**

## Validação local antes de publicar

```sh
npm install
npm test
npm run build
npm run dev
```

Verificar especialmente num telemóvel (larguras 320, 360, 390, 430 px): criação de prova sem campos, entrada no Hub, escolha de kart, `P10/P27`, abertura de configurações, mudança de sessão e estados sem Live Timing. No desktop validar navegação, estratégia, importação/simulação e exportação de arquivo.

Publicar no GitHub/Vercel **apenas após** o build e o teste de navegação real passarem.
