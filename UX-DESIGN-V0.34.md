# Pitmaster V0.34 — CONTROL TOWER
## Design rationale / especificação UX operacional

**Objetivo**: permitir que um piloto ou gestor amador, mesmo sem estratega dedicado, compreenda o estado da prova, identifique riscos e execute a próxima ação útil sem decorar a interface.

### Princípios de produto

1. **Uma decisão prioritária, não quinze gráficos concorrentes.** O primeiro cartão mostra o próximo passo seguro e o motivo, com CTA única.
2. **Informação de origem explícita.** Live Timing fresco, dados simulados, importações e feed desatualizado têm rótulos diferentes. Nunca se apresenta ausência de dados como situação calma.
3. **Primeiro controlar, depois analisar.** Primeiro decisão, piloto, stint e boxes; depois ritmo, tempos de volta e rivais. Análise avançada continua disponível, sem competir pelo primeiro olhar.
4. **Operações frequentes ao alcance do polegar.** Registar pit e abrir estratégia são ações diretas em mobile; as restantes ferramentas não ocupam o caminho principal.
5. **Nada salta durante uma corrida.** Posições, métricas e cartões têm áreas reservadas; números tabulares, estados vazios e textos truncados reduzem instabilidade visual.
6. **Cores comunicam estados.** Laranja para ações primárias; azul para informação; verde para estado confirmado; âmbar/vermelho para atenção. A mensagem escrita e ícones reforçam o significado.
7. **Equipa por defeito, sem expor dados.** Logo em bucket privado com RLS, imagens processadas para WebP e marca de água subtil que não disputa legibilidade. Acesso à prova continua isolado por equipa.
8. **Erros recuperáveis.** Estados vazios e bloqueios incluem uma ação concreta; credenciais e permissões não são mascaradas pelo design.

### Percursos-chave

**Entrar numa corrida**: Provas → Continuação da prova → Corrida → identificação do kart → recomendação segura → acompanhar piloto/box → análise apenas quando necessária.

**Entrada na box**: pista → aviso de proximidade ao limite → CTA Estratégia ou Pit → registo de entrada → confirmar novo piloto/saída → sincronização da prova.

**Novo utilizador**: convite do administrador → autenticação → Provas privadas ou equipa atribuída → prova escolhida → modo de consulta ou gestão conforme permissões.

**Adicionar logo**: Provas → Espaço da equipa → Adicionar logo (gestores) → converter para WebP 640px → upload privado → URL assinada válida 60 min, renovação cada 45 min → logo na área da equipa e cockpit, opção de watermark no Perfil.

### Regras de dados

- Não inferir histórico de pits anterior à ligação se não foi enviado pelo feed ou sincronizado na cloud.
- Não converter automaticamente uma simulação ou arquivo em dados de corrida real.
- A classificação **oficial** só é marcada como tal quando o feed fornece dados; as projeções são identificadas separadamente.
- Respeitar o regulamento específico da prova; tempo máximo de stint, paragens, trocas e limites variam consoante o evento.
- Uma prova privada não aparece a outras contas. Provas na equipa aparecem apenas aos membros autorizados, controladas pelo Supabase RLS.

### Implementação

- `src/raceDecision.ts`: hierarquia independente de prioridades; testável sem React.
- `src/RaceControlDesktop.tsx`: cockpit desktop em 4 zonas decisórias.
- `src/MobilePitWall.tsx`: cockpit mobile, passos operacionais e ações rápidas.
- `src/pitmaster-v034.css`: tokens, tipografia, cores, estados, navegação e breakpoints.
- `src/RaceLibrary.tsx`: ponto de retoma contextual para provas em curso/preparação.
- `src/cloud/{team.ts,TeamHub.tsx}`: identidade da equipa privada e configurável.
- `src/main.tsx`: integração, navegação simplificada, renovação do logo, perfil como centro de definições.

### Critérios de aceitação em prova real

1. Um utilizador novo identifica em menos de um olhar o próximo passo e o estado do kart, sem formação (validar em teste assistido).
2. Num ecrã 360–390px, ações principais ≥44 px de altura; sem scroll horizontal e com navegação fixa inferior.
3. Mudanças numéricas e placeholders não alteram a altura do painel de proximidade.
4. Falha de timing ou entrada em modo sim/arquivo muda visivelmente proveniência da informação.
5. Simular pit, penalização e stint urgente com perfis de acesso distintos. Confirmar que os alertas não se sobrepõem indevidamente aos botões.
6. Testar no Sol/boxes, com brilho elevado, vibração, stress e uso com luvas; recolher observações de pilotos.
7. Testar sessões de 7/12/24 horas para renovação de imagem, temporizadores e reconexões.

### Bases de pesquisa

- Nielsen Norman Group: `https://www.nngroup.com/articles/ten-usability-heuristics/` (estado do sistema, reconhecimento, prevenção de erros).
- W3C WCAG 2.2: `https://www.w3.org/TR/WCAG22/` (contraste, foco, dimensão dos alvos).
- FIA Karting Endurance Sporting Regulations (exemplo de intervenção em pit e troca de piloto, **não** regulamento universal): `https://www.fia.com/sites/default/files/fia_msg2024_sporting_regulations_karting_endurance.pdf`.
- Supabase Storage Private Buckets: `https://supabase.com/docs/guides/storage/buckets/fundamentals`.
- Exemplo comparativo de funcionalidade de endurance, não cópia visual: PitCaptain Kart Endurance, página da App Store.

### Limites honestos

Isto é um redesenho implementado e sujeito a validação, não uma certificação de acessibilidade nem um teste com pilotos reais. Neste ambiente os testes Node e a pré-visualização estática foram executados; o build React/Vite da aplicação completa depende da instalação das dependências npm e precisa de validação na Vercel. O carregamento real de um logo também precisa de uma conta de equipa para teste end-to-end.
