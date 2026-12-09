# Pitmaster V0.38 — Track Intelligence & Biblioteca de Pistas

## Melhorias incluídas

1. **Contexto 04 = quem está fisicamente à tua volta (estimativa por passagem)**, não a posição na classificação: kart antes e depois do nosso nos pontos META/S1/S2, intervalo temporal, tendências de ritmo (mediana de até cinco voltas recentes), última volta, posição oficial, pits e avisos. Abre detalhes sem alterar a seleção do nosso kart. Em mobile há cartões compactos e expansíveis. A classificação oficial continua em Análise.
2. **Biblioteca de Pistas no Supabase**: tabela de circuitos e traçados partilhada com utilizadores autenticados, gestão restrita à administração. A partir da preparação de prova, selecionar pista preenche nome, fornecedor e URL guardado; é obrigatório confirmar se o URL do evento ainda é válido. Não inclui URLs inventados. Menu geral → Biblioteca de pistas.
3. **Cabeçalho da equipa redesenhado**: identidade, logótipo, troca de equipa, atualizar, calendário, gerir e indicação de prova em preparação quando aplicável. Marca de água do Team Lineup com presença visual revista.
4. **Fotos no iPhone**: aceita HEIC quando o navegador decodificar; JPEG/PNG/WebP; tenta WebP e usa JPG para fotografia individual ou PNG para logótipo se o Safari não o produzir. Buckets privados Supabase ajustados para MIME e nomes reais. Se o HEIC não for decodificável, apresenta erro legível e pede JPG.
5. **Associar conta Pitmaster a piloto**: Preparar prova → Pilotos, por piloto, seleccionar conta de um membro da equipa. Um utilizador não pode ser atribuído a dois nomes na mesma prova. Ligações guardadas no workspace e no snapshot de sincronização da prova; contas não convidadas continuam fora da lista.
6. **Sem optimização de armazenamento nesta versão**: IndexedDB, arquivo histórico e carregamento progressivo continuam no backlog futuro conforme pedido.

## Limitações relevantes

- A posição relativa em pista depende de passagens recentes **no mesmo ponto**. Sem GPS não podemos medir distância física nem provar a ordem entre todos os karts. O cálculo aceita apenas passagens a menos de 30 segundos. Se faltarem, mostra dados indisponíveis.
- O ritmo compara voltas registadas **após** ligar; não recupera o histórico de uma corrida já iniciada automaticamente.
- A associação conta ↔ piloto é uma estrutura inicial. Estatísticas acumuladas por utilizador serão uma funcionalidade posterior; não atribui automaticamente voltas oficiais se não houver uma atribuição de turnos fiável.
- Os endereços de Live Timing são guardados por pista, mas muitos serviços mudam de URL conforme a sessão e podem necessitar de permissões de acesso. Não constitui integração universal com todos os eventos.
- Não existe integração RaceBox nesta versão.

## Estado de validação

- **Passaram todos os testes automatizados** no ambiente desta entrega, incluindo os testes novos V0.38.
- **Supabase atualizado e verificado**: RLS da biblioteca de pistas, buckets privados e respetivos MIME.
- **Build completo Vite/React não executado**: `npm install` falhou por falta de acesso DNS ao registo npm (EAI_AGAIN); o bundle na Vercel, as fotografias reais no Safari e o Live Timing precisam de testes finais.

## Instalação

1. Faz backup das provas antes de atualizar.
2. Substitui os ficheiros do repositório pelos incluídos neste ZIP. Mantém as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` de produção.
3. Verifica o build na Vercel e abre a aplicação em janela privada para confirmar a versão Beta 0.38.
4. Nas opções gerais abre a **Biblioteca de pistas** e regista primeiro as pistas e URLs confirmados (só admin).
5. Em **Preparar prova** escolhe uma pista guardada; na etapa Pilotos associa contas reais aos pilotos.
6. Testa a secção 04 com um feed com passagens e confirma no iPhone que os cartões de proximidade aparecem sem overflow.

## Dados

A migração aplicada ao projeto Supabase desta conversa foi `pitmaster_v038_track_catalog_mobile_image_fallback`. O ficheiro `supabase/007_pitmaster_tracks_mobile_media.sql` é uma cópia para documentação e instalação em projeto novo; **não executar uma segunda vez no projeto de produção já migrado**.
