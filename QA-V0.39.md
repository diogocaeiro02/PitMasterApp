# Checklist QA V0.39 — Race Reliability

- [ ] Vercel: build sem erros, versão BETA / 0.39.
- [ ] Abrir prova sem timing: não aparece uma classificação atual fictícia.
- [ ] Ligar feed real: a idade do último pacote é atualizada.
- [ ] Cortar internet por mais de 45 segundos: aviso de cronometragem desatualizada, sem proximidade atual fictícia.
- [ ] Restabelecer ligação: não regista pit só porque o primeiro snapshot após reconexão apresenta `inPit=true`.
- [ ] Voltas diferentes junto ao mesmo ponto: kart dobrado não é indicado como rival imediatamente à frente/atrás.
- [ ] Volta desconhecida ou passagem noutro setor: não inventa intervalo.
- [ ] Registar entrada manual, receber sinal de entrada automático: não duplica o pit.
- [ ] Registar entrada manual e receber saída pelo feed: pede confirmação do próximo piloto.
- [ ] Testar pit sem transição `inPit` observada: não regista automaticamente.
- [ ] Abrir preparação: checklist indica ligação, identificação da equipa e dados reais em falta.
- [ ] Confirmar que todas as funções da V0.38 (equipas, pilotos, logo, calendário, biblioteca de pistas e estratégia) continuam acessíveis.
- [ ] Verificar no iPhone que badges, botões e painel de dados não ficam escondidos pela navbar inferior.
- [ ] Verificar com dois dispositivos e duas contas reais a sincronização das provas partilhadas.

Observação: os testes automatizados são importantes, mas não substituem observação ao vivo do fornecedor de cronometragem.
