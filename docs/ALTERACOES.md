# Alterações — Pitmaster V0.43

## V0.42 — navegação e sessões

- Separação entre menu global e menu contextual da prova; correção do separador Pilotos duplicado.
- Preparar → Sessões centraliza Treinos, Qualificação, Superqualificação e Endurance.
- Editar/reordenar não muda o acompanhamento. A ativação é explícita, com confirmação quando necessária.
- Qualificação mantém foco em resultados e não apresenta um formulário de fases duplicado.

## V0.42.1 — revisão e limpeza do projeto

- Consolidadas dezenas de notas de versões anteriores num README e cinco documentos atuais.
- Removidas pré-visualizações históricas não usadas pela app e um ficheiro `tsbuildinfo` gerado.
- Corrigidos oito testes que dependiam de um caminho absoluto de TypeScript, tornando-os portáteis para GitHub Actions.
- Eliminado um workflow de GitHub Actions duplicado; mantém-se apenas CI com testes e build.
- Atualizado `.env.example` para não apontar por omissão para o projeto de produção.
- Adicionado teste de higiene de pacote e alinhado o número de versão `0.42.1`.

Não foram removidos módulos da aplicação, testes de versões anteriores, migrações Supabase, políticas de acesso nem o template de convites. Não foram efetuadas migrações na base de dados.

## V0.43 — Team & Race Operations

- **Diretório administrativo de contas e convites:** consultar no Perfil as contas existentes, confirmações e convites pendentes. Os dados são disponibilizados por Edge Function com validação independente da sessão e do papel administrador; não há chaves secretas no frontend. A função foi publicada no Supabase, com JWT obrigatório.
- **Convites:** mensagens mais claras para limites do serviço de emails. SMTP privado não foi configurado por falta de credenciais de fornecedor; o limite do serviço integrado permanece. O diretório não permite reenviar/retirar convites nesta versão.
- **Criação rápida de sessões:** modelos Qualificação + Endurance, Treinos + Qualificação + Endurance e Qualificação + Superqualificação + Endurance. Não duplicam fases já existentes, nem interrompem a sessão ativa. Uma qualificação acrescentada mais tarde é inserida antes de uma endurance existente sem reordenar fases anteriores.
- **Regulamento reutilizável:** cópia opcional de regras de outra prova do mesmo espaço disponível no dispositivo, com confirmação quando existem regras atuais; não copia pilotos, históricos ou stints.
- **Pendências operacionais:** painel compacto de Race Control em desktop/mobile, com prioridade para feed desatualizado, penalizações e limite de stint, e acesso direto à ferramenta relevante. A aplicação não valida nem aplica automaticamente sanções.
- **Mobile:** botões de toque maiores, campos com tipografia que evita zoom do Safari e melhorias de disposição das fases e de áreas fixas com safe areas.
- **Testes:** novas verificações para modelos, ordem/ativação de sessões, relógios e alertas, segurança do diretório e estrutura da versão. Mantida bateria histórica.

**Estado:** testes Node e análise sintática TypeScript/TSX confirmados; compilação Vite completa e testes de navegador real ainda dependem da instalação das dependências npm. A biblioteca Supabase e os dados históricos de corridas foram mantidos. Sem novas migrações SQL.
