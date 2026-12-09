# QA V0.27

## Testes locais de lógica

- [x] Criar e validar códigos de convite.
- [x] Guardar, recuperar e desligar associação de salas no navegador.
- [x] Rejeitar URL não HTTPS e chaves secretas no frontend.
- [x] Guardar/restaurar sessão de autenticação em armazenamento de teste.
- [x] Simular criação/entrada de sala e leitura/gravação REST.
- [x] Simular uma escrita concorrente e verificar resposta de conflito.
- [x] Verificar presença de políticas RLS e funções SQL no ficheiro de migração.

## Ainda por verificar com o projeto Supabase real

- [ ] Executar a migração no SQL Editor sem erros.
- [ ] Receber link mágico/código de login e confirmar sessão em dois navegadores.
- [ ] Criar a sala A e aderir a partir do dispositivo B com outra conta.
- [ ] Confirmar que um terceiro utilizador sem convite não consegue ler os dados da sala.
- [ ] Alterar um nome no PC A e confirmar reflexo no B.
- [ ] Alterar a estratégia simultaneamente no A e B e confirmar conflito sem perda de dados.
- [ ] Testar corte de Internet e reconexão.
- [ ] Testar reload mantendo a sala ativa no mesmo separador.
- [ ] Validar estado demo/simulador nunca enviado.
- [ ] Testar layout mobile e desktop em navegadores reais.
- [ ] `npm run build` passa.

A checklist é deliberadamente conservadora: sem prova real não há garantia de fiabilidade durante uma endurance.
