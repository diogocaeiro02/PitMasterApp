# Checklist QA V0.37

- [ ] Login individual continua a exigir convite; não existe registo público.
- [ ] Abre Perfil no iPhone e no desktop, sem overflow horizontal.
- [ ] Fotografia JPG do perfil carrega; mostra imagem no perfil, topo e Team Lineup.
- [ ] Fotografia HEIC do iPhone carrega quando Safari a suporta; erros informam claramente.
- [ ] Fotografia removida desaparece de todos os pontos após atualização.
- [ ] Uma segunda conta na mesma equipa vê a fotografia; uma conta exterior não a consegue consultar.
- [ ] Logótipo da equipa aparece por trás dos membros depois de carregado.
- [ ] Membros sem foto têm iniciais, sem imagem quebrada.
- [ ] Team Lineup com mais de seis membros permite abrir a lista completa.
- [ ] Gestão de Equipas continua em página própria, sem edição misturada nas definições globais.
- [ ] «Mais» no menu da equipa apresenta opções gerais; «Mais» durante corrida apresenta apenas opções da corrida.
- [ ] Qualificação, penalizações, histórico e Live Timing continuam acessíveis nas opções da corrida.
- [ ] Os dados anteriores da corrida e estratégia não sofrem alteração.
- [ ] Os cartões e a barra do stint não sofrem regressões em mobile.

**Verificação automática:** `npm test` (inclui `test:v037`).
