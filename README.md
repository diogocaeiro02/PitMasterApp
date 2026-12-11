# PITMASTER — Race Intelligence (V0.43)

Webapp de apoio à gestão de corridas de karting. Base tecnológica: React 19, TypeScript e Vite 6. A navegação tem três âmbitos: **conta/equipa**, **prova** e **sessão**. O acesso requer autenticação Supabase.

## Instalar e validar

Requisitos: Node.js 22 e npm.

```bash
npm install
npm test
npm run build
npm run dev
```

A aplicação de produção usa o diretório `dist/`. **Não publiques apenas porque os testes passaram**: confirma também o build, o login e os percursos principais no navegador. A V0.43 foi verificada com os testes Node; a compilação React/Vite completa não foi possível no ambiente de preparação porque o registo npm estava inacessível.

## Configuração da conta

Copia `.env.example` para `.env.local` e configura `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` com a URL e chave pública do teu próprio projeto Supabase. O prefixo `VITE_` expõe estes valores ao navegador: **nunca uses chaves secretas ou `service_role`**. Sem autenticação configurada, não é possível entrar na aplicação.

As contas são geridas por convites; a app não aceita inscrições públicas. O administrador pode consultar contas confirmadas e convites pendentes em Perfil → Contas e convites, através de uma Edge Function protegida. A configuração de SMTP próprio continua a ser necessária para aumentar os limites de envio de emails. As migrações em `supabase/` são mantidas para instalação de uma nova base; **não as voltes a executar automaticamente sobre a base de produção existente**.

## Onde encontrar cada funcionalidade

- **Global:** Provas, Calendário, Equipas e Pilotos. Em Mais: Biblioteca de Pistas e Perfil/Definições.
- **Na prova:** Ao vivo, Qualificação (quando aplicável), Estratégia, Análise e Preparar. As operações adicionais pertencem a Mais da prova.
- **Preparar → Sessões:** acrescentar, ordenar e configurar Treinos, Qualificação, Superqualificação, Endurance ou formato personalizado. **Editar não ativa**; os modelos rápidos acrescentam apenas as sessões em falta, colocando uma Qualificação antes de uma Endurance já existente. Ativar outra sessão exige ação explícita e pode interromper a ligação ao Live Timing.
- **Regulamento, pilotos, pista e Live Timing:** são definidos na preparação da respetiva prova, não nos menus globais. Em Regulamento, podes copiar as regras de outra prova do mesmo espaço guardada neste dispositivo; confirma sempre os valores oficialmente aplicáveis.

## Cuidados com dados e decisões

O Race Control destaca pendências operacionais prioritárias (stint, penalizações e feed desatualizado), sem tomar decisões automaticamente. Faz backup das provas antes de atualizar ou limpar dados do navegador. Os históricos locais e os dados partilhados na cloud não são equivalentes. O Live Timing (Apex/RaceFacer) é experimental: confirma a sessão, o kart, a frescura dos dados e o regulamento oficial. Proximidade e estratégia são **estimativas**, não tempos/penalizações oficiais; as voltas de sessões diferentes não devem ser misturadas.

## Documentação atual

- [`docs/DEPLOY.md`](docs/DEPLOY.md) — Supabase, GitHub, Vercel e atualizações seguras.
- [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) — organização e decisões de persistência/sessões.
- [`docs/LIVE-TIMING.md`](docs/LIVE-TIMING.md) — Apex, RaceFacer, análise e limitações.
- [`docs/VALIDACAO.md`](docs/VALIDACAO.md) — testes e checklist desktop/mobile.
- [`docs/ALTERACOES.md`](docs/ALTERACOES.md) — alterações relevantes desta revisão.

As versões anteriores não têm documentos separados neste pacote: a implementação e os respetivos testes foram conservados. Os scripts SQL e o template de convite em `supabase/` também foram conservados.
