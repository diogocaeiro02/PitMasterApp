# Pitmaster V0.35 — Correções UX e estratégia adaptativa

## Origem e objetivo
Atualização incremental da V0.34, baseada nos 12 problemas e requisitos reportados nos testes mobile/desktop. Mantém contas por convite, equipas, provas, perfis, sincronização, análise e conectores existentes. Não elimina provas nem altera dados Supabase automaticamente.

## O que mudou

1. **Mais** — o painel deixa de entrar no fluxo da página, pode ser fechado pelo mesmo botão, no X, fora do painel ou por Escape. Adapta-se a desktop e telemóvel.
2. **Configuração da prova** — largura, padding, alinhamento das ações avançadas e espaçamentos mais consistentes.
3. **Estratégia** — cartões e estados vazios mais compactos e sem mensagens repetidas; menos concorrência entre cores decorativas.
4. **Logo da equipa** — marca de água menos apagada, mantendo os dados de cronometragem prioritários. Gestão da identidade dentro do Perfil.
5. **Mobile** — contenção de overflow horizontal, campos de tamanho adequado no Safari e viewport de escala fixa conforme solicitado. A desativação do zoom do navegador pode afetar utilizadores que precisem de ampliação de acessibilidade.
6. **Espaço da Equipa** — seletor compacto na aba Provas; gestão de equipa, pilotos e logo no Perfil.
7. **Estratégia ligada à realidade** — pit real confirmada, mesmo não prevista, fecha o stint e preserva o piloto/tempo observado; entrada e saída reais substituem os tempos previstos associados. Replaneia o futuro apenas quando o regulamento permite; quando não é viável, mantém o plano e mostra um aviso para decisão humana. O stint atual e os concluídos não são editáveis na grelha do plano.
8. **Plano por defeito** — ao entrar na Estratégia com os pilotos e regras essenciais configurados, gera uma primeira distribuição equilibrada, mas só quando ainda não existe plano e não existem stints reais. Nunca apaga um plano guardado.
9. **Calendário** — acesso direto no menu principal da equipa, com provas privadas/partilhadas, vista mensal e lista. É um calendário de **provas com data**; eventos independentes como treinos ainda não são suportados.
10. **Quatro tempos de volta** — “Volta mais rápida (Prova)”, “Volta mais rápida (Equipa)”, “Melhor volta (Stint)” e “Última volta (Stint)” na corrida.
11. **HUD do stint** — barra pequena, estável e fixa acima da navegação inferior; um toque abre a gestão do piloto (ativando os detalhes da corrida quando necessário).
12. **Copilot** — painel “Ver análise / Porquê? / Cenários” renderizado diretamente no body, sem ficar atrás das camadas animadas. No mobile usa uma folha inferior com scroll próprio, botão fechar e Escape.

## Limitações de dados reais
- O Live Timing só confirma eventos de pit automaticamente quando transmite um estado de entrada/saída suficientemente específico. Os contadores agregados ou uma nova ligação a meio da corrida **não** permitem recuperar horários históricos exatos.
- Na integração experimental de pits live, `Date.now()` é o momento da **receção no navegador**. Não é um timestamp certificado pelo circuito; pode haver atraso de transmissão. A apresentação de milissegundos não garante precisão oficial de 1 ms.
- Caso não seja possível validar o replaneamento com as restrições do regulamento, o futuro fica por confirmar; os factos registados nunca são corrigidos para “caber” no plano.
- O calendário reutiliza as provas já guardadas e sincronizadas; não cria novas tabelas ou gestão de eventos independentes.

## Instalação
1. **Exportar o backup** das provas atuais e guardar cópia do ZIP anterior.
2. Substituir no repositório os ficheiros desta versão; preservar as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no Vercel.
3. Confirmar o novo deployment como **Ready** e testar no iPhone **Provas, Mais, Calendário, Estratégia e Copilot**.
4. Para verificar a estratégia real, usar uma prova de **teste**, simular ou registar entrada/saída das boxes e confirmar o bloqueio do stint e o aviso de replaneamento. Não confiar apenas em simulação como validação para uma corrida real.

## Verificações efetuadas
- `npm test` executa os testes pré-existentes até V0.34 e os de regressão V0.35, incluindo os cenários de pit não planeada, preservação do histórico e regras inviáveis.
- Validação de sintaxe TS/TSX de todos os ficheiros com o transpilador TypeScript instalado no ambiente.
- Não foi possível executar `npm run build` nem um teste interativo real do browser/Vercel: não foi possível instalar as dependências React/Vite neste ambiente sem acesso à rede. É indispensável confirmar o build e o comportamento numa publicação de teste.

**Estado:** build e QA cross-device pendentes. Não houve publicação direta no GitHub/Vercel nesta execução.
