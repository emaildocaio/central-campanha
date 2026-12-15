-- =========================================================================
-- Plano de Campanha — comentários das atividades (aba /plano)
-- Banco: projeto Supabase da campanha (joqlnqeynitmnzbvgoek).
-- Rode este script no SQL Editor do Supabase (Dashboard > SQL Editor > New query).
-- =========================================================================

create table if not exists public.plano_comentarios (
  id         uuid primary key default gen_random_uuid(),
  -- ID da tarefa na planilha/lista mestra ("01".."67"). Texto, não FK,
  -- porque as tarefas ainda vivem no JSON estático (src/data/plano).
  tarefa_id  text not null,
  autor      text not null,
  texto      text not null,
  created_at timestamptz not null default now()
);

create index if not exists plano_comentarios_tarefa_idx
  on public.plano_comentarios (tarefa_id, created_at);

-- RLS ---------------------------------------------------------------------
-- Ferramenta interna SEM login: liberamos leitura e inserção anônimas, mas
-- NÃO criamos policy de update/delete — assim ninguém edita ou apaga o
-- comentário de outra pessoa pela chave pública. O autor é um campo digitado
-- (não há autenticação), então tratamos como um mural de recados assinado.
alter table public.plano_comentarios enable row level security;

drop policy if exists "comentarios_leitura_publica" on public.plano_comentarios;
create policy "comentarios_leitura_publica"
  on public.plano_comentarios
  for select
  using (true);

drop policy if exists "comentarios_insercao_publica" on public.plano_comentarios;
create policy "comentarios_insercao_publica"
  on public.plano_comentarios
  for insert
  with check (
    char_length(trim(autor)) between 1 and 80
    and char_length(trim(texto)) between 1 and 2000
  );
