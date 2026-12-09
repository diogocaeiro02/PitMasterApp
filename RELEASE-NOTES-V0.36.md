# Pitmaster V0.36 — Equipas e Provas mais limpas

Atualização incremental sobre a V0.35. Preserva as funcionalidades existentes de Live Timing, estratégia, sincronização, autenticação por convite e calendário.

## Alterações entregues

### 1. Gestão de equipas — página independente
- Perfil → Gestão de equipas abre a página própria, **fora de Definições da aplicação**.
- O mesmo destino está acessível no seletor compacto da página Provas e no menu «Mais».
- Seletor de equipa, identidade/logótipo, membros e permissões, e criação de novas equipas estão separados em secções bem identificadas.
- Logo confinado a uma moldura quadrada, sem imagem gigante ou texto por trás de formulários.
- A marca de água da equipa é apresentada apenas em páginas de corrida, não nas áreas de configuração ou no perfil.
- Gestão de equipa é autorizada pelas mesmas permissões existentes (responsável ou gestor). Não houve alterações à base de dados.

### 2. Página Provas — seletor compacto
- Correção da regra `flex:1` que fazia a área do avatar crescer e aparecer como caixa vazia.
- Seletor da equipa com grelha de colunas estáveis em desktop e mobile.
- Botões de atualizar e calendário mantêm dimensões fixas e não deslocam o seletor.

### 3. Cartões das provas — ações discretas
- Eliminado o botão vermelho «Eliminar» que estava sempre visível nos cartões.
- Ações agrupadas num menu de três pontos no canto superior direito, com **Abrir prova** e **Eliminar prova**.
- O menu fecha ao tocar fora, pressionar `Escape` ou selecionar uma opção.
- A eliminação mantém o diálogo de confirmação e as verificações de permissões e sincronização da V0.35.

## Sobre RaceBox
A conversa sobre ligação direta à RaceBox ficou em fase de viabilidade. **Não foi introduzida nesta versão uma ligação Bluetooth ou um importador não testado**: é necessário confirmar o modelo e o modo de recolha (iPhone, Android ou PC), bem como o protocolo e acesso aos dados. O conector Apex/RaceFacer não foi alterado.

## Instalação
1. Faz uma cópia de segurança das provas em Perfil → Definições da aplicação.
2. Substitui os ficheiros no repositório pelos desta versão, mantendo as variáveis de ambiente da Vercel.
3. Confirma que o deployment está Ready e testa no iPhone e no desktop.

## Validação executada
- `npm test`: testes existentes e novo teste da V0.36.
- Sintaxe TS/TSX dos quatro ficheiros alterados verificada pelo analisador TypeScript.
- Sem alterações ao Supabase.

**Limitação:** a compilação `npm run build` não pôde ser executada neste ambiente porque as dependências React/Vite não estão instaladas e o registry npm não estava acessível (`EAI_AGAIN`). O build e a interação visual precisam de ser validados na Vercel e no Safari.
