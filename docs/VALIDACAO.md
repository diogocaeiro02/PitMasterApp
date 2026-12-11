# Validação da Pitmaster V0.46

`npm test` inclui a regressão do protocolo Apex.

`npm run test:v044` reproduz os pacotes observados da corrida normal Race 31, incluindo os 12 karts na tabela inicial, posições, voltas, atualizações de células, mensagens com múltiplos comandos, contagem decrescente e passagens.

`npm run build` executa `tsc -b && vite build`. Só declarar o deployment pronto após `Ready` na Vercel.

Verificar no iPhone e desktop: criar a prova, os 6 passos de preparação, ativar sessão, abrir cockpit, selecionar kart, receber classificação e ficar sem mensagens durante mais de 45 s. Não confiar em dados desatualizados.

## Casos novos V0.45

- Com uma conta responsável, editar alcunha, cargo de piloto, identidade e consultar o audit log; confirmar persistência ao atualizar a página. Testar criar nova equipa e ver o respetivo responsável sem violação de RLS.
- Com conta gestor, tentar alterar/remover outro gestor e responsável: a API tem de rejeitar.
- Remover um membro de teste deve retirar apenas a associação à equipa, nunca eliminar a conta ou os stints.
- Selecionar provas privadas, depois outra equipa, e verificar que o seletor não é cortado por containers. Em «Gerir equipa» não deve existir selector ou botão criar equipa.
- Piloto com provas em duas pistas: sem melhor volta global; recordes apenas por pista, e comparação condicionada a provas/voltas comuns.
- Apex Race 31 identifica 12 karts, mantém atualizações; sessões Sessie 36 → Sessie 37 apresentam 2 e depois 10 karts e não misturam as voltas. Temporizador `dyn1|text`, marcador `*out` e chegada de bandeira de xadrez não geram passagens falsas.
- Confirmar ecrã desktop, tablet e iPhone com zoom 100%, dropdowns completos e áreas de toque.

**Compilação real pendente:** o npm externo não estava acessível no ambiente que criou a versão. Exigir Vercel `Ready` antes de usar em corrida.

## Casos novos V0.46

1. Durante uma sessão Apex real, forçar/esperar uma nova grelha integral sem novo `init`. O número de voltas e passagens já recebidas não pode descer a zero.
2. Iniciar outra sessão (`init|p|` ou `init|r|`) e confirmar que os dados da sessão anterior não reaparecem.
3. Confirmar no perfil de carreira uma volta de ~30 s e outra de duração maior que quatro minutos numa pista identificada, desde que os dados e o stint sejam reais. Leituras inferiores a 10 s e de outro kart não devem ser contadas.
4. No contexto «Provas privadas», não carregar estatísticas de provas de equipas e não sugerir outro piloto no seletor. Num contexto de equipa, mostrar apenas membros da equipa selecionada.
5. Em mobile, testar o dropdown das equipas, foco de teclado, acessibilidade e scroll dos separadores. Confirmar que «Gerir equipa» não inclui criação ou mudança de equipa.
6. No GitHub/Vercel, verificar `npm test`, `npm run build` e deployment `Ready`; testar integração Supabase e feed live com permissões reais.
