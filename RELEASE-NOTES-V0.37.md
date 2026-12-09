# Pitmaster V0.37 — Team Lineup e identidade dos pilotos

## Melhorias incluídas

- **Fotografia de perfil individual:** adiciona, substitui ou remove em Perfil. O navegador recorta ao centro e converte para WebP de 512 × 512 px. Aceita JPG, PNG, WebP e HEIC/HEIF quando o dispositivo os conseguir abrir. Limite do original: 8 MB; otimização final: até 1 MB.
- **Team Lineup:** no topo de Provas quando está selecionada uma equipa, apresenta todos os membros (os seis primeiros em destaque e os restantes através de «Ver todos»), com fotografia ou inicial, username e função. Tocar num colega abre um resumo; tocar no próprio abre o Perfil.
- **Marca da equipa no fundo:** logótipo em maior dimensão e suavemente integrado por trás do Team Lineup. Marca de água na vista de corrida ligeiramente maior. Não usa imagem se a equipa não tiver um logótipo associado no servidor.
- **Perfil mais clean:** modal com 860 px de largura no desktop, dados em grelha e definições adicionais recolhidas por defeito. A gestão de equipas mantém-se numa página própria.
- **Navegação contextual:** «Mais» mostra áreas globais fora da corrida e abre «Opções da corrida» quando estás numa prova. Preparação, Qualificação, Histórico, Penalizações e Live Timing ficam nesta última área.
- **Identidade no cabeçalho:** a foto do utilizador autenticado aparece no botão Perfil.
- **Logótipo pequeno:** enquadramento do logótipo da equipa ajustado, preservando proporções sem deformação.

## Dados e privacidade

- `public.pitmaster_profiles.avatar_path` guarda apenas o caminho da imagem.
- `pitmaster-pilot-avatars` é um bucket **privado**; só o titular pode escrever ou remover. O titular e membros das mesmas equipas podem ler, com RLS.
- O frontend utiliza links assinados temporários (30 minutos). Os links não devem ser partilhados publicamente: podem ser abertos por quem os possua durante a sua validade.
- Não existe chave administrativa no frontend.
- Alteração de Supabase já aplicada ao projeto `plihgbgpqjstbrjjopvh`; não é necessário correr SQL novamente nesse projeto. Guardámos uma cópia em `supabase/006_pitmaster_pilot_avatars.sql` para futuras instalações.

## Antes de publicar

1. Faz uma cópia de segurança das provas existentes.
2. Atualiza os ficheiros do GitHub e confirma a compilação e deployment na Vercel.
3. Verifica no iPhone e no desktop: adicionar e remover fotografia, trocar equipa, mostrar Team Lineup, expandir a lista de membros e usar os menus «Mais» dentro e fora da corrida.
4. **Volta a carregar o logótipo da VERTIS PRO em Gestão de Equipas:** a verificação de 09/12/2026 encontrou ambas as equipas VERTIS sem `logo_path` e o bucket sem ficheiros. O logo não pode ser reconstruído automaticamente.

## Limitações de testes

- Os testes automatizados Node.js passaram.
- A sintaxe TypeScript/TSX foi analisada.
- Não foi possível fazer `npm install` / build React/Vite: o ambiente devolveu `EAI_AGAIN` para `registry.npmjs.org`.
- O upload real de uma fotografia, o funcionamento no Safari e a compilação final devem ser testados na app publicada. Não foram efetuadas alterações no GitHub ou na Vercel.
