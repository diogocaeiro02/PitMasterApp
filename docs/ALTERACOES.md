# Pitmaster V0.46 — Estabilidade de live timing e estatísticas

## Melhorias desta versão

| Área | Estado | Confirmação |
| --- | --- | --- |
| Apex: grid com `tbody` e atualização multiparâmetro | Preservado da V0.44–45 | Fixtures Race 31 e sessões 36/37 |
| Apex: atualizar a grelha sem apagar passagens ou voltas | **Corrigido V0.46** | Regressão no `test-v044.mjs` |
| Apex: nova sessão não reutiliza resultados da anterior | Preservado e testado | Fixtures de sessões 36/37 |
| Dashboard: identificar kart, estado do feed e dados antigos | Preservado da V0.39–45 | Testes de timing e estado |
| Navbar sem Modo Foco global | Preservado da V0.44 | `test-v044.mjs` |
| Preparar: 6 passos alinhados, Revisão na mesma linha | Preservado da V0.44 | `test-v044.mjs` e CSS |
| Dropdown de kart pesquisável | Preservado da V0.44 | `test-kart-selection.mjs` |
| Dropdown de equipas pesquisável, com identidade | Preservado da V0.45; acessibilidade melhorada V0.46 | `test-v045.mjs` |
| Gestão de equipa sem trocar/criar equipa internamente | Preservado da V0.45 | `test-v045.mjs` |
| Gerir membros, alcunhas, cargos, expulsão/saída, identidade, auditoria | Preservado da V0.45 | RPCs e testes de permissões |
| Perfil piloto sem «melhor volta global» entre pistas | Preservado da V0.45 | `test-v045.mjs` |
| Voltas de 30 s e 5 min nas estatísticas (sem confundir pistas) | **Corrigido V0.46** | `test-v046.mjs` |
| Provas privadas separadas das equipas no histórico e seletor | **Corrigido V0.46** | `test-v046.mjs` |
| Responsividade e foco dos separadores e dropdowns | Aperfeiçoado V0.46 | `pitmaster-v046.css`; exige QA visual |
| Migração SQL adicional | **Não necessária** | Reutiliza a migração 008 aplicada na V0.45 |

## O que já vinha da V0.45

- **Seletor de contexto** visual e pesquisável: provas pessoais e equipas com nome, imagem e quantidade de membros. Criação de equipa só no contexto global (fora de «Gerir equipa»); versão mobile com painel maior.
- **Gestão de equipa** restrita à equipa ativa: separadores Membros, Identidade, Acessos e convites, Atividade; avatars e nomes, username e alcunha específica da equipa, edição de cargo, remoção confirmada, saída voluntária, transferência de responsabilidade pelo responsável, identidade (nome, sigla, cor, descrição, logótipo), adesão de contas já confirmadas e log administrativo no Supabase.
- **Permissões no servidor**: gestor não altera/remove responsável ou outro gestor; não é possível apagar o último responsável; transferência de responsabilidade explícita. Os registos pessoais e provas históricas não são apagados ao remover um membro.
- **Driver Intelligence**: Resumo, Evolução por pista, Pistas com recordes e ritmo próprios, Histórico atribuído, Comparação de pilotos que partilham a mesma prova; remove a melhor volta global entre circuitos; sinaliza dados não verificados, amostras insuficientes e stints antigos sem associação.
- **Apex Timing**: melhorias posteriores à V0.44 para temporizador com `dyn1|text`, fim de sessão, sinal `*out`, reinicialização sem misturar duas sessões. Testes com duas capturas reais: Race 31 e Sessie 36 / Sessie 37.
- **Preservado da V0.44**: parser do `grid||<tbody>` e atualizações multiparâmetro; seletor pesquisável de karts; foco dentro do cockpit, simulador nas ferramentas, navbar limpa, assistente com seis passos alinhados.

## Verificações e limitações

`npm test` executado com sucesso nesta versão. Os testes Node não são substitutos de `npm run build`, QA visual em desktop/mobile ou validação com uma fonte Apex real. Sem acesso às dependências de frontend neste ambiente, a compilação definitiva deve ser verificada no GitHub Actions e Vercel.

Não há descoberta garantida de WSS por HTTPS arbitrário, nem registos competitivos normalizados sem referências reais. Não foram efetuadas alterações às contas ou às provas existentes na cloud.
