# V0.24.1 — Seleção explícita do kart

Correção dirigida ao problema de identificação automática da equipa.

- O simulador deixa de atribuir o kart #7 quando nenhum foi escolhido. A simulação pode ser aberta sem kart da equipa definido; para simular ações específicas de um kart é necessário selecioná-lo.
- A importação de um ficheiro não escolhe automaticamente a primeira equipa do feed.
- O seletor desktop mantém sempre a opção «Escolher kart / equipa», incluindo com Live Timing ativo; o seletor mobile já suportava a opção vazia.
- Retirado o exemplo «7» do campo de preparação.
- A seleção explícita continua guardada por prova. As escolhas anteriores são preservadas, incluindo o kart #7 quando já constava dos dados locais, porque a aplicação não consegue distinguir uma escolha real de uma escolha automática de versões antigas. Para a limpar, usar «Escolher kart / equipa».

**Validação necessária antes de publicar:** `npm install`, `npm test` e `npm run build`. Validar também a interface real no navegador.
